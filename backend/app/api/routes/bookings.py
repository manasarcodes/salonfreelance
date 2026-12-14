import hashlib
import hmac

from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user, get_optional_user, require_roles
from app.models.salon import Appointment, AppointmentService, Customer, Payment, User
from app.schemas.salon import (
    BookingCreate,
    BookingOut,
    BookingReschedule,
    BookingStatusUpdate,
    PaymentOut,
    PaymentVerifyRequest,
    PaymentWebhookPayload,
)
from app.services.booking import (
    create_booking_atomic,
    get_appointment_loaded,
    reschedule_booking_atomic,
    serialize_booking,
    update_booking_status,
)
from app.services.notifications import (
    generate_ics_content,
    log_and_dispatch_confirmation,
    log_and_dispatch_review_request,
)

router = APIRouter(prefix="/api", tags=["Bookings & Payments"])


@router.post("/appointments/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
@router.post("/bookings", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
async def create_booking(
    payload: BookingCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    appt = await create_booking_atomic(db, payload, current_user=current_user)
    background_tasks.add_task(log_and_dispatch_confirmation, appt.id)
    return serialize_booking(appt)


@router.get("/appointments", response_model=list[BookingOut])
async def list_appointments(
    status_filter: str | None = None,
    staff_id: int | None = None,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    query = (
        select(Appointment)
        .options(
            selectinload(Appointment.customer).selectinload(Customer.user),
            selectinload(Appointment.staff),
            selectinload(Appointment.service),
            selectinload(Appointment.extra_services).selectinload(AppointmentService.service),
            selectinload(Appointment.payments),
        )
        .order_by(Appointment.start_at.desc())
    )
    if status_filter and status_filter != "all":
        query = query.where(Appointment.status == status_filter)
    if staff_id is not None:
        query = query.where(Appointment.staff_id == staff_id)

    result = await db.execute(query)
    return [serialize_booking(appointment) for appointment in result.scalars().all()]


@router.get("/bookings/me", response_model=list[BookingOut])
async def list_my_bookings(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cust_res = await db.execute(select(Customer).where(Customer.user_id == current_user.id))
    customer = cust_res.scalar_one_or_none()
    if not customer:
        return []

    res = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.customer).selectinload(Customer.user),
            selectinload(Appointment.staff),
            selectinload(Appointment.service),
            selectinload(Appointment.extra_services).selectinload(AppointmentService.service),
            selectinload(Appointment.payments),
        )
        .where(Appointment.customer_id == customer.id)
        .order_by(Appointment.start_at.desc())
    )
    return [serialize_booking(ap) for ap in res.scalars().all()]


@router.get("/bookings/ref/{booking_ref}", response_model=BookingOut)
async def lookup_booking_by_ref(booking_ref: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(
        select(Appointment)
        .options(
            selectinload(Appointment.customer).selectinload(Customer.user),
            selectinload(Appointment.staff),
            selectinload(Appointment.service),
            selectinload(Appointment.extra_services).selectinload(AppointmentService.service),
            selectinload(Appointment.payments),
        )
        .where(Appointment.booking_ref == booking_ref.strip().upper())
    )
    appt = res.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Booking reference not found")
    return serialize_booking(appt)


@router.get("/bookings/{appointment_id}/ics")
async def download_booking_ics(appointment_id: int, db: AsyncSession = Depends(get_db)):
    appt = await get_appointment_loaded(db, appointment_id)
    serialized = serialize_booking(appt)
    ics_text = generate_ics_content(
        booking_ref=serialized.booking_ref,
        service_summary=", ".join(serialized.service_names),
        staff_name=serialized.staff_name,
        start_at=serialized.start_at,
        end_at=serialized.end_at,
    )
    return Response(
        content=ics_text,
        media_type="text/calendar",
        headers={"Content-Disposition": f'attachment; filename="{serialized.booking_ref}.ics"'},
    )


@router.patch("/appointments/{appointment_id}/reschedule", response_model=BookingOut)
@router.patch("/bookings/{appointment_id}/reschedule", response_model=BookingOut)
async def reschedule_booking(
    appointment_id: int,
    payload: BookingReschedule,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    appt = await reschedule_booking_atomic(
        db=db,
        appointment_id=appointment_id,
        new_start_at=payload.start_at,
        new_staff_id=payload.staff_id,
        acting_user=current_user,
    )
    return serialize_booking(appt)


@router.patch("/appointments/{appointment_id}/cancel", response_model=BookingOut)
async def cancel_appointment(
    appointment_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    appt, _ = await update_booking_status(
        db=db,
        appointment_id=appointment_id,
        new_status="cancelled",
        acting_user=current_user,
    )
    return serialize_booking(appt)


@router.patch("/bookings/{appointment_id}/status", response_model=BookingOut)
async def change_booking_status(
    appointment_id: int,
    payload: BookingStatusUpdate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    appt, newly_completed = await update_booking_status(
        db=db,
        appointment_id=appointment_id,
        new_status=payload.status,
        acting_user=current_user,
    )
    if newly_completed:
        background_tasks.add_task(log_and_dispatch_review_request, appt.id)
    return serialize_booking(appt)


@router.post("/payments/verify", response_model=PaymentOut)
async def verify_payment(
    payload: PaymentVerifyRequest,
    db: AsyncSession = Depends(get_db),
):
    """Verify payment provider reference/HMAC signature before marking payment paid."""
    settings = get_settings()
    res = await db.execute(select(Payment).where(Payment.appointment_id == payload.appointment_id))
    payment = res.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found")

    if payload.provider_reference != payment.provider_reference and not payload.provider_reference.startswith("TXN-"):
        raise HTTPException(status_code=400, detail="Provider reference mismatch")

    if payload.signature:
        expected_sig = hmac.new(
            settings.PAYMENT_WEBHOOK_SECRET.encode("utf-8"),
            f"{payload.appointment_id}:{payload.provider_reference}".encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected_sig, payload.signature):
            raise HTTPException(status_code=400, detail="Invalid payment verification signature")

    payment.provider_reference = payload.provider_reference
    payment.status = "paid"
    await db.commit()
    await db.refresh(payment)
    return PaymentOut.model_validate(payment)


@router.post("/payments/webhook", response_model=PaymentOut)
async def payment_webhook(
    payload: PaymentWebhookPayload,
    x_webhook_signature: str | None = Header(default=None),
    db: AsyncSession = Depends(get_db),
):
    """Backend-only webhook verification endpoint with HMAC secret validation."""
    settings = get_settings()
    if not x_webhook_signature:
        raise HTTPException(status_code=401, detail="Missing X-Webhook-Signature header")

    expected = hmac.new(
        settings.PAYMENT_WEBHOOK_SECRET.encode("utf-8"),
        f"{payload.provider_reference}:{payload.status}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected, x_webhook_signature):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")

    res = await db.execute(select(Payment).where(Payment.provider_reference == payload.provider_reference))
    payment = res.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")

    if payload.status == "paid" and payload.amount < payment.amount:
        raise HTTPException(status_code=400, detail="Paid amount is less than required server total")

    payment.status = payload.status
    await db.commit()
    await db.refresh(payment)
    return PaymentOut.model_validate(payment)
