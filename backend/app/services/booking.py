import asyncio
import json
import secrets
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from weakref import WeakKeyDictionary

from fastapi import HTTPException, status
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.models.salon import (
    Appointment,
    AppointmentService,
    BookingAuditLog,
    CancellationPolicy,
    Customer,
    GiftCard,
    Payment,
    SalonSetting,
    Service,
    Staff,
    User,
)
from app.schemas.salon import BookingCreate, BookingOut, PaymentOut
from app.services.availability import (
    ensure_utc,
    get_eligible_staff_for_services,
    is_staff_available_for_window,
)
from app.services.notifications import award_loyalty_points_for_completion

# In-process per-event-loop per-stylist lock complements PostgreSQL SELECT ... FOR UPDATE and protects SQLite dev mode.
_staff_locks_by_loop: WeakKeyDictionary[asyncio.AbstractEventLoop, dict[int, asyncio.Lock]] = WeakKeyDictionary()


def _get_staff_lock(staff_id: int) -> asyncio.Lock:
    loop = asyncio.get_running_loop()
    loop_locks = _staff_locks_by_loop.get(loop)
    if loop_locks is None:
        loop_locks = {}
        _staff_locks_by_loop[loop] = loop_locks
    if staff_id not in loop_locks:
        loop_locks[staff_id] = asyncio.Lock()
    return loop_locks[staff_id]


def _generate_booking_ref() -> str:
    return f"SLN-{secrets.token_hex(3).upper()}"


async def _lock_staff_and_verify(
    db: AsyncSession,
    staff_id: int,
    start_utc: datetime,
    end_utc: datetime,
    exclude_appointment_id: int | None = None,
) -> tuple[bool, str]:
    settings = get_settings()
    if settings.is_postgres:
        # Row-level lock on the stylist record prevents phantom inserts under READ COMMITTED.
        await db.execute(select(Staff.id).where(Staff.id == staff_id).with_for_update())
        await db.execute(
            select(Appointment.id)
            .where(
                and_(
                    Appointment.staff_id == staff_id,
                    Appointment.status.in_(["pending", "confirmed"]),
                    Appointment.start_at < end_utc,
                    Appointment.end_at > start_utc,
                )
            )
            .with_for_update()
        )
    return await is_staff_available_for_window(
        db,
        staff_id=staff_id,
        start_at=start_utc,
        end_at=end_utc,
        exclude_appointment_id=exclude_appointment_id,
    )


async def _resolve_or_create_customer(
    db: AsyncSession,
    payload: BookingCreate,
    acting_user_id: int | None,
    acting_user_role: str | None,
) -> Customer:
    if acting_user_id is not None and acting_user_role == "customer":
        res = await db.execute(select(Customer).where(Customer.user_id == acting_user_id))
        customer = res.scalar_one_or_none()
        if customer:
            if payload.customer_phone:
                customer.phone = payload.customer_phone
            customer.marketing_consent = customer.marketing_consent or payload.marketing_consent
            if payload.consultation_quiz is not None:
                customer.consultation_profile = json.dumps(payload.consultation_quiz.model_dump())
            return customer

    # Match existing user by email if present
    user_res = await db.execute(select(User).where(User.email == payload.customer_email))
    matched_user = user_res.scalar_one_or_none()
    if matched_user:
        cust_res = await db.execute(select(Customer).where(Customer.user_id == matched_user.id))
        customer = cust_res.scalar_one_or_none()
        if customer:
            if payload.customer_phone:
                customer.phone = payload.customer_phone
            if payload.consultation_quiz is not None:
                customer.consultation_profile = json.dumps(payload.consultation_quiz.model_dump())
            return customer

    # Match existing guest customer by email
    guest_res = await db.execute(select(Customer).where(Customer.guest_email == payload.customer_email))
    guest = guest_res.scalar_one_or_none()
    if guest:
        guest.guest_name = payload.customer_name
        guest.phone = payload.customer_phone
        guest.marketing_consent = guest.marketing_consent or payload.marketing_consent
        if payload.consultation_quiz is not None:
            guest.consultation_profile = json.dumps(payload.consultation_quiz.model_dump())
        return guest

    customer = Customer(
        user_id=matched_user.id if matched_user else None,
        phone=payload.customer_phone,
        marketing_consent=payload.marketing_consent,
        consultation_profile=json.dumps(payload.consultation_quiz.model_dump())
        if payload.consultation_quiz is not None
        else "{}",
        guest_name=payload.customer_name,
        guest_email=payload.customer_email,
    )
    db.add(customer)
    await db.flush()
    return customer


async def create_booking_atomic(
    db: AsyncSession,
    payload: BookingCreate,
    current_user: User | None = None,
) -> Appointment:
    """Create a booking with server-enforced price/duration and zero double-booking guarantees."""
    acting_user_id = current_user.id if current_user else None
    acting_user_role = current_user.role if current_user else None
    unique_service_ids = list(dict.fromkeys(payload.service_ids))
    services_res = await db.execute(
        select(Service).where(and_(Service.id.in_(unique_service_ids), Service.active.is_(True)))
    )
    services_map = {s.id: s for s in services_res.scalars().all()}
    if len(services_map) != len(unique_service_ids):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="One or more selected services were not found or are inactive",
        )

    ordered_services = [services_map[sid] for sid in unique_service_ids]
    total_duration = sum(s.duration_minutes for s in ordered_services)
    total_price = sum((Decimal(s.price) for s in ordered_services), Decimal("0.00"))
    service_snapshots = [(s.id, Decimal(s.price), s.duration_minutes) for s in ordered_services]

    start_utc = ensure_utc(payload.start_at)
    if start_utc <= datetime.now(timezone.utc) - timedelta(minutes=5):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot book an appointment in the past",
        )
    end_utc = start_utc + timedelta(minutes=total_duration)

    eligible_staff = await get_eligible_staff_for_services(
        db, unique_service_ids, staff_id=payload.staff_id
    )
    if not eligible_staff:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active stylist is assigned to all selected services",
        )

    candidate_ids = sorted(s.id for s in eligible_staff)
    last_reason = "No stylist available for the selected slot"

    # Acquire lock(s) sequentially in sorted ID order to avoid deadlocks.
    for candidate_id in candidate_ids:
        async with _get_staff_lock(candidate_id):
            # Ensure a fresh DB transaction snapshot strictly after acquiring the lock.
            if db.in_transaction():
                await db.rollback()
            ok, reason = await _lock_staff_and_verify(db, candidate_id, start_utc, end_utc)
            if ok:
                return await _finalize_booking_insert(
                    db=db,
                    payload=payload,
                    acting_user_id=acting_user_id,
                    acting_user_role=acting_user_role,
                    chosen_staff_id=candidate_id,
                    service_snapshots=service_snapshots,
                    total_price=total_price,
                    start_utc=start_utc,
                    end_utc=end_utc,
                )
            last_reason = reason

    raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=last_reason)


async def _finalize_booking_insert(
    db: AsyncSession,
    payload: BookingCreate,
    acting_user_id: int | None,
    acting_user_role: str | None,
    chosen_staff_id: int,
    service_snapshots: list[tuple[int, Decimal, int]],
    total_price: Decimal,
    start_utc: datetime,
    end_utc: datetime,
) -> Appointment:
    settings = get_settings()
    customer = await _resolve_or_create_customer(db, payload, acting_user_id, acting_user_role)

    payable_amount = total_price
    gift_card_paid = Decimal("0.00")

    if payload.gift_card_code:
        gc_query = select(GiftCard).where(GiftCard.code == payload.gift_card_code.strip().upper())
        if settings.is_postgres:
            gc_query = gc_query.with_for_update()
        gc_res = await db.execute(gc_query)
        gift_card = gc_res.scalar_one_or_none()
        if not gift_card or not gift_card.active:
            raise HTTPException(status_code=400, detail="Invalid or inactive gift card code")
        if ensure_utc(gift_card.expires_at) < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Gift card has expired")
        if Decimal(gift_card.remaining_balance) <= Decimal("0.00"):
            raise HTTPException(status_code=400, detail="Gift card has zero remaining balance")

        deduction = min(Decimal(gift_card.remaining_balance), payable_amount)
        gift_card.remaining_balance = Decimal(gift_card.remaining_balance) - deduction
        payable_amount -= deduction
        gift_card_paid = deduction

    setting_res = await db.execute(select(SalonSetting).limit(1))
    salon_setting = setting_res.scalar_one_or_none()
    initial_status = "pending" if (salon_setting and salon_setting.require_manual_approval) else "confirmed"

    combined_notes = payload.consultation_notes.strip()
    if payload.consultation_quiz is not None:
        quiz_summary = (
            f"Hair: {payload.consultation_quiz.hair_type or 'N/A'} | "
            f"Skin: {payload.consultation_quiz.skin_type or 'N/A'} | "
            f"Look: {payload.consultation_quiz.desired_look or 'N/A'}"
        )
        combined_notes = f"{quiz_summary}\n{combined_notes}".strip()

    booking_ref = _generate_booking_ref()
    appointment = Appointment(
        booking_ref=booking_ref,
        customer_id=customer.id,
        staff_id=chosen_staff_id,
        service_id=service_snapshots[0][0],
        start_at=start_utc,
        end_at=end_utc,
        status=initial_status,
        consultation_notes=combined_notes,
        total_price=total_price,
        reminder_consent=payload.reminder_consent,
    )
    db.add(appointment)
    await db.flush()

    for svc_id, svc_price, svc_duration in service_snapshots:
        db.add(
            AppointmentService(
                appointment_id=appointment.id,
                service_id=svc_id,
                price_snapshot=svc_price,
                duration_snapshot=svc_duration,
            )
        )

    payment_status = "paid" if payable_amount == Decimal("0.00") else "pending"
    provider_ref = (
        f"GC:{payload.gift_card_code.strip().upper()}"
        if gift_card_paid > 0 and payable_amount == Decimal("0.00")
        else f"PAY-{booking_ref}"
    )
    db.add(
        Payment(
            appointment_id=appointment.id,
            amount=payable_amount,
            status=payment_status,
            provider_reference=provider_ref,
        )
    )

    db.add(
        BookingAuditLog(
            appointment_id=appointment.id,
            changed_by_user_id=acting_user_id,
            old_status="new",
            new_status=initial_status,
        )
    )

    await db.commit()
    return await get_appointment_loaded(db, appointment.id)


async def get_appointment_loaded(db: AsyncSession, appointment_id: int) -> Appointment:
    res = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.customer).selectinload(Customer.user),
            selectinload(Appointment.staff),
            selectinload(Appointment.service),
            selectinload(Appointment.extra_services).selectinload(AppointmentService.service),
            selectinload(Appointment.payments),
        )
        .execution_options(populate_existing=True)
        .where(Appointment.id == appointment_id)
    )
    appt = res.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return appt


def serialize_booking(appt: Appointment) -> BookingOut:
    cust = appt.customer
    cust_name = cust.user.name if cust and cust.user else (cust.guest_name if cust else "Guest")
    cust_email = cust.user.email if cust and cust.user else (cust.guest_email if cust else "")
    cust_phone = cust.phone if cust else ""

    extra_names = [es.service.name for es in appt.extra_services if es.service]
    service_names = extra_names if extra_names else ([appt.service.name] if appt.service else [])

    latest_payment = appt.payments[-1] if appt.payments else None
    payment_out = PaymentOut.model_validate(latest_payment) if latest_payment else None

    return BookingOut(
        id=appt.id,
        booking_ref=appt.booking_ref,
        customer_id=appt.customer_id,
        customer_name=cust_name,
        customer_email=cust_email,
        customer_phone=cust_phone,
        staff_id=appt.staff_id,
        staff_name=appt.staff.name if appt.staff else "",
        service_id=appt.service_id,
        service_name=appt.service.name if appt.service else "",
        service_names=service_names,
        start_at=ensure_utc(appt.start_at),
        end_at=ensure_utc(appt.end_at),
        status=appt.status,
        total_price=appt.total_price,
        consultation_notes=appt.consultation_notes,
        reminder_consent=appt.reminder_consent,
        created_at=ensure_utc(appt.created_at),
        payment=payment_out,
    )


async def reschedule_booking_atomic(
    db: AsyncSession,
    appointment_id: int,
    new_start_at: datetime,
    new_staff_id: int | None,
    acting_user: User,
) -> Appointment:
    appt = await get_appointment_loaded(db, appointment_id)
    if acting_user.role == "customer":
        if not appt.customer or appt.customer.user_id != acting_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to modify this appointment")
        if appt.status in ("completed", "cancelled", "no_show"):
            raise HTTPException(status_code=400, detail="This appointment can no longer be rescheduled")

    duration_minutes = int((ensure_utc(appt.end_at) - ensure_utc(appt.start_at)).total_seconds() // 60)
    target_staff_id = new_staff_id or appt.staff_id
    start_utc = ensure_utc(new_start_at)
    end_utc = start_utc + timedelta(minutes=duration_minutes)

    if start_utc <= datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Rescheduled time must be in the future")

    service_ids = [es.service_id for es in appt.extra_services] or [appt.service_id]
    eligible = await get_eligible_staff_for_services(db, service_ids, staff_id=target_staff_id)
    if not eligible:
        raise HTTPException(status_code=400, detail="Selected stylist does not perform all services in this booking")

    async with _get_staff_lock(target_staff_id):
        ok, reason = await _lock_staff_and_verify(
            db,
            staff_id=target_staff_id,
            start_utc=start_utc,
            end_utc=end_utc,
            exclude_appointment_id=appt.id,
        )
        if not ok:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=reason)

        old_status = appt.status
        appt.staff_id = target_staff_id
        appt.start_at = start_utc
        appt.end_at = end_utc
        db.add(
            BookingAuditLog(
                appointment_id=appt.id,
                changed_by_user_id=acting_user.id,
                old_status=old_status,
                new_status=appt.status,
            )
        )
        await db.commit()

    return await get_appointment_loaded(db, appt.id)


async def assign_booking_specialist_atomic(
    db: AsyncSession,
    appointment_id: int,
    new_staff_id: int,
    acting_user: User,
) -> Appointment:
    """Link or reassign a client appointment to a qualified specialist without double-booking."""
    appt = await get_appointment_loaded(db, appointment_id)
    if appt.status in ("completed", "cancelled", "no_show"):
        raise HTTPException(status_code=400, detail="Cannot reassign a closed appointment")

    if appt.staff_id == new_staff_id:
        return appt

    service_ids = [es.service_id for es in appt.extra_services] or [appt.service_id]
    eligible = await get_eligible_staff_for_services(db, service_ids, staff_id=new_staff_id)
    if not eligible:
        raise HTTPException(
            status_code=400,
            detail="Selected specialist is not assigned to all services in this appointment",
        )

    start_utc = ensure_utc(appt.start_at)
    end_utc = ensure_utc(appt.end_at)
    async with _get_staff_lock(new_staff_id):
        ok, reason = await _lock_staff_and_verify(
            db,
            staff_id=new_staff_id,
            start_utc=start_utc,
            end_utc=end_utc,
            exclude_appointment_id=appt.id,
        )
        if not ok:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=reason)

        appt.staff_id = new_staff_id
        db.add(
            BookingAuditLog(
                appointment_id=appt.id,
                changed_by_user_id=acting_user.id,
                old_status=appt.status,
                new_status=appt.status,
            )
        )
        await db.commit()

    return await get_appointment_loaded(db, appt.id)


async def update_booking_status(
    db: AsyncSession,
    appointment_id: int,
    new_status: str,
    acting_user: User,
) -> tuple[Appointment, bool]:
    """Transition appointment status with policy enforcement, audit logging, and loyalty triggers."""
    appt = await get_appointment_loaded(db, appointment_id)
    old_status = appt.status

    if acting_user.role == "customer":
        if not appt.customer or appt.customer.user_id != acting_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to update this appointment")
        if new_status != "cancelled":
            raise HTTPException(status_code=403, detail="Customers may only cancel their appointments")
        if old_status in ("completed", "cancelled", "no_show"):
            raise HTTPException(status_code=400, detail="Appointment cannot be cancelled in its current state")

        policy_res = await db.execute(select(CancellationPolicy).limit(1))
        policy = policy_res.scalar_one_or_none()
        min_hours = policy.min_hours_notice if policy else 12
        hours_remaining = (ensure_utc(appt.start_at) - datetime.now(timezone.utc)).total_seconds() / 3600
        if hours_remaining < min_hours:
            raise HTTPException(
                status_code=400,
                detail=f"Self-service cancellation requires at least {min_hours} hours notice. Please contact the concierge.",
            )

    if old_status == new_status:
        return appt, False

    if new_status in ("pending", "confirmed") and old_status not in ("pending", "confirmed"):
        start_utc = ensure_utc(appt.start_at)
        if start_utc <= datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A past appointment cannot be reactivated",
            )

        service_ids = [item.service_id for item in appt.extra_services] or [appt.service_id]
        eligible_staff = await get_eligible_staff_for_services(
            db, service_ids, staff_id=appt.staff_id
        )
        if not eligible_staff:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="The assigned stylist is no longer available for this appointment",
            )

        async with _get_staff_lock(appt.staff_id):
            ok, reason = await _lock_staff_and_verify(
                db,
                staff_id=appt.staff_id,
                start_utc=start_utc,
                end_utc=ensure_utc(appt.end_at),
                exclude_appointment_id=appt.id,
            )
            if not ok:
                raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=reason)

            appt.status = new_status
            db.add(
                BookingAuditLog(
                    appointment_id=appt.id,
                    changed_by_user_id=acting_user.id,
                    old_status=old_status,
                    new_status=new_status,
                )
            )
            await db.commit()
            return await get_appointment_loaded(db, appt.id), False

    appt.status = new_status
    db.add(
        BookingAuditLog(
            appointment_id=appt.id,
            changed_by_user_id=acting_user.id,
            old_status=old_status,
            new_status=new_status,
        )
    )

    newly_completed = new_status == "completed" and old_status != "completed"
    if newly_completed:
        await award_loyalty_points_for_completion(db, appt)
        # Mark pending payment paid upon in-salon completion if still pending
        for payment in appt.payments:
            if payment.status == "pending":
                payment.status = "paid"

    await db.commit()
    return await get_appointment_loaded(db, appt.id), newly_completed
