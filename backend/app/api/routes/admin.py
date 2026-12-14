from datetime import datetime, timedelta, timezone
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import and_, delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import hash_password, require_roles
from app.models.salon import (
    Appointment,
    AppointmentService,
    CancellationPolicy,
    Customer,
    LoyaltyPoint,
    NotificationLog,
    Payment,
    Review,
    SalonSetting,
    Service,
    Staff,
    StaffBreak,
    StaffHour,
    StaffService,
    User,
)
from app.schemas.salon import (
    AdminKPIsOut,
    AnalyticsReportOut,
    BookingAssignStaff,
    BookingOut,
    CancellationPolicyOut,
    CancellationPolicyUpdate,
    CategoryRevenueItem,
    CustomerCRMOut,
    CustomerNoteUpdate,
    LoyaltyAdjustRequest,
    NotificationLogOut,
    ReviewModerateRequest,
    ReviewOut,
    SalonSettingOut,
    SalonSettingUpdate,
    ServiceCreate,
    ServiceOut,
    ServiceUpdate,
    StaffBreakIn,
    StaffBreakOut,
    StaffCreate,
    StaffHourIn,
    StaffHourOut,
    StaffOut,
    StaffUpdate,
)
from app.services.availability import SALON_TZ, ensure_utc
from app.services.booking import assign_booking_specialist_atomic, serialize_booking
from app.services.notifications import send_24h_reminder

router = APIRouter(prefix="/api/admin", tags=["Admin & Staff Dashboard"])


async def _build_kpis(db: AsyncSession) -> AdminKPIsOut:
    now_local = datetime.now(SALON_TZ)
    today_start_utc = now_local.replace(hour=0, minute=0, second=0, microsecond=0).astimezone(timezone.utc)
    today_end_utc = today_start_utc + timedelta(days=1)
    month_start_utc = now_local.replace(day=1, hour=0, minute=0, second=0, microsecond=0).astimezone(timezone.utc)
    now_utc = datetime.now(timezone.utc)

    appts_res = await db.execute(select(Appointment).options(selectinload(Appointment.payments)))
    all_appts = list(appts_res.scalars().all())
    cust_res = await db.execute(select(Customer.id))
    total_customers = len(cust_res.scalars().all())

    today_count = sum(
        1
        for a in all_appts
        if today_start_utc <= ensure_utc(a.start_at) < today_end_utc and a.status != "cancelled"
    )
    upcoming_count = sum(
        1
        for a in all_appts
        if ensure_utc(a.start_at) >= now_utc and a.status in ("pending", "confirmed")
    )
    pending_approvals = sum(1 for a in all_appts if a.status == "pending")

    monthly_revenue = Decimal("0.00")
    for a in all_appts:
        if ensure_utc(a.start_at) >= month_start_utc and a.status in ("confirmed", "completed"):
            paid_sum = sum((Decimal(p.amount) for p in a.payments if p.status == "paid"), Decimal("0.00"))
            monthly_revenue += paid_sum if paid_sum > 0 else (Decimal(a.total_price) if a.status == "completed" else Decimal("0.00"))

    total_appts = len(all_appts)
    cancelled_count = sum(1 for a in all_appts if a.status == "cancelled")
    cancellation_rate = round((cancelled_count / total_appts) * 100, 1) if total_appts else 0.0

    return AdminKPIsOut(
        today_appointments=today_count,
        total_customers=total_customers,
        upcoming_bookings=upcoming_count,
        monthly_revenue=monthly_revenue,
        cancellation_rate=cancellation_rate,
        pending_approvals=pending_approvals,
    )


@router.get("/kpis", response_model=AdminKPIsOut)
async def get_admin_kpis(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    return await _build_kpis(db)


@router.get("/reports", response_model=AnalyticsReportOut)
async def get_analytics_reports(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    kpis = await _build_kpis(db)
    appts_res = await db.execute(select(Appointment).options(selectinload(Appointment.service)))
    appts = list(appts_res.scalars().all())

    cat_map: dict[str, dict] = {}
    status_breakdown: dict[str, int] = {"pending": 0, "confirmed": 0, "completed": 0, "cancelled": 0, "no_show": 0}
    for a in appts:
        status_breakdown[a.status] = status_breakdown.get(a.status, 0) + 1
        cat = a.service.category if a.service else "Other"
        if cat not in cat_map:
            cat_map[cat] = {"bookings": 0, "revenue": Decimal("0.00")}
        cat_map[cat]["bookings"] += 1
        if a.status in ("confirmed", "completed"):
            cat_map[cat]["revenue"] += Decimal(a.total_price)

    revenue_by_category = [
        CategoryRevenueItem(category=k, bookings=v["bookings"], revenue=v["revenue"])
        for k, v in sorted(cat_map.items())
    ]
    return AnalyticsReportOut(kpis=kpis, revenue_by_category=revenue_by_category, status_breakdown=status_breakdown)


@router.get("/appointments", response_model=list[BookingOut])
async def list_all_appointments(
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
    if staff_id:
        query = query.where(Appointment.staff_id == staff_id)

    res = await db.execute(query)
    return [serialize_booking(a) for a in res.scalars().all()]


@router.patch("/appointments/{appointment_id}/assign", response_model=BookingOut)
async def assign_appointment_specialist(
    appointment_id: int,
    payload: BookingAssignStaff,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("staff", "admin")),
):
    appt = await assign_booking_specialist_atomic(
        db=db,
        appointment_id=appointment_id,
        new_staff_id=payload.staff_id,
        acting_user=current_user,
    )
    return serialize_booking(appt)


@router.get("/settings", response_model=SalonSettingOut)
async def get_salon_settings(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(select(SalonSetting).limit(1))
    setting = res.scalar_one_or_none()
    if not setting:
        setting = SalonSetting()
        db.add(setting)
        await db.commit()
        await db.refresh(setting)
    return SalonSettingOut.model_validate(setting)


@router.patch("/settings", response_model=SalonSettingOut)
async def update_salon_settings(
    payload: SalonSettingUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    res = await db.execute(select(SalonSetting).limit(1))
    setting = res.scalar_one_or_none()
    if not setting:
        setting = SalonSetting()
        db.add(setting)

    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(setting, k, v)
    await db.commit()
    await db.refresh(setting)
    return SalonSettingOut.model_validate(setting)


@router.patch("/policies/cancellation", response_model=CancellationPolicyOut)
async def update_cancellation_policy(
    payload: CancellationPolicyUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    res = await db.execute(select(CancellationPolicy).limit(1))
    policy = res.scalar_one_or_none()
    if not policy:
        policy = CancellationPolicy(**payload.model_dump())
        db.add(policy)
    else:
        policy.min_hours_notice = payload.min_hours_notice
        policy.fee_percentage = payload.fee_percentage
        policy.policy_text = payload.policy_text
    await db.commit()
    await db.refresh(policy)
    return CancellationPolicyOut.model_validate(policy)


# --- Service Management ---
@router.post("/services", response_model=ServiceOut, status_code=status.HTTP_201_CREATED)
async def create_service(
    payload: ServiceCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    svc = Service(**payload.model_dump())
    db.add(svc)
    await db.commit()
    await db.refresh(svc)
    return ServiceOut.model_validate(svc)


@router.patch("/services/{service_id}", response_model=ServiceOut)
async def update_service(
    service_id: int,
    payload: ServiceUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    res = await db.execute(select(Service).where(Service.id == service_id))
    svc = res.scalar_one_or_none()
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found")
    for k, v in payload.model_dump(exclude_none=True).items():
        setattr(svc, k, v)
    await db.commit()
    await db.refresh(svc)
    return ServiceOut.model_validate(svc)


@router.delete("/services/{service_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_service(
    service_id: int,
    hard: bool = False,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    res = await db.execute(select(Service).where(Service.id == service_id))
    svc = res.scalar_one_or_none()
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found")
    if hard:
        has_appts = (
            await db.execute(select(Appointment.id).where(Appointment.service_id == service_id).limit(1))
        ).first() is not None
        has_extra = (
            await db.execute(
                select(AppointmentService.appointment_id)
                .where(AppointmentService.service_id == service_id)
                .limit(1)
            )
        ).first() is not None
        if has_appts or has_extra:
            svc.active = False
        else:
            await db.delete(svc)
    else:
        svc.active = False
    await db.commit()


# --- Staff Management ---
@router.post("/staff", response_model=StaffOut, status_code=status.HTTP_201_CREATED)
async def create_staff_member(
    payload: StaffCreate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    user_id = None
    if payload.email and payload.password:
        existing_u = await db.execute(select(User).where(User.email == payload.email.lower()))
        if existing_u.scalar_one_or_none():
            raise HTTPException(status_code=400, detail="Email already registered")
        user = User(
            name=payload.name.strip(),
            email=payload.email.lower(),
            password_hash=hash_password(payload.password),
            role="staff",
        )
        db.add(user)
        await db.flush()
        user_id = user.id

    staff = Staff(
        user_id=user_id,
        name=payload.name.strip(),
        gender=payload.gender,
        bio=payload.bio,
        specialty=payload.specialty,
        avatar_url=payload.avatar_url,
        active=payload.active,
    )
    db.add(staff)
    await db.flush()

    for sid in payload.service_ids:
        db.add(StaffService(staff_id=staff.id, service_id=sid))
    for h in payload.hours:
        db.add(StaffHour(staff_id=staff.id, weekday=h.weekday, start_time=h.start_time, end_time=h.end_time))

    await db.commit()
    loaded = await db.execute(
        select(Staff)
        .options(selectinload(Staff.service_links), selectinload(Staff.hours))
        .where(Staff.id == staff.id)
    )
    m = loaded.scalar_one()
    return StaffOut(
        id=m.id,
        user_id=m.user_id,
        name=m.name,
        gender=m.gender,
        bio=m.bio,
        specialty=m.specialty,
        avatar_url=m.avatar_url,
        active=m.active,
        service_ids=[l.service_id for l in m.service_links],
        hours=[StaffHourOut.model_validate(h) for h in m.hours],
    )


@router.patch("/staff/{staff_id}", response_model=StaffOut)
async def update_staff_member(
    staff_id: int,
    payload: StaffUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    res = await db.execute(
        select(Staff)
        .options(selectinload(Staff.service_links), selectinload(Staff.hours))
        .where(Staff.id == staff_id)
    )
    member = res.scalar_one_or_none()
    if not member:
        raise HTTPException(status_code=404, detail="Stylist not found")

    for k, v in payload.model_dump(exclude_none=True, exclude={"service_ids"}).items():
        setattr(member, k, v)

    if payload.service_ids is not None:
        await db.execute(delete(StaffService).where(StaffService.staff_id == staff_id))
        for sid in payload.service_ids:
            db.add(StaffService(staff_id=staff_id, service_id=sid))

    await db.commit()
    res = await db.execute(
        select(Staff)
        .options(selectinload(Staff.service_links), selectinload(Staff.hours))
        .where(Staff.id == staff_id)
    )
    m = res.scalar_one()
    return StaffOut(
        id=m.id,
        user_id=m.user_id,
        name=m.name,
        gender=m.gender,
        bio=m.bio,
        specialty=m.specialty,
        avatar_url=m.avatar_url,
        active=m.active,
        service_ids=[l.service_id for l in m.service_links],
        hours=[StaffHourOut.model_validate(h) for h in m.hours],
    )


@router.put("/staff/{staff_id}/hours", response_model=list[StaffHourOut])
async def set_staff_hours(
    staff_id: int,
    hours: list[StaffHourIn],
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(select(Staff).where(Staff.id == staff_id))
    if not res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Stylist not found")

    await db.execute(delete(StaffHour).where(StaffHour.staff_id == staff_id))
    created: list[StaffHour] = []
    for h in hours:
        row = StaffHour(staff_id=staff_id, weekday=h.weekday, start_time=h.start_time, end_time=h.end_time)
        db.add(row)
        created.append(row)
    await db.commit()
    for row in created:
        await db.refresh(row)
    return [StaffHourOut.model_validate(r) for r in created]


@router.get("/staff/{staff_id}/breaks", response_model=list[StaffBreakOut])
async def list_staff_breaks(
    staff_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(select(StaffBreak).where(StaffBreak.staff_id == staff_id).order_by(StaffBreak.start_at))
    return [StaffBreakOut.model_validate(b) for b in res.scalars().all()]


@router.post("/staff/{staff_id}/breaks", response_model=StaffBreakOut, status_code=status.HTTP_201_CREATED)
async def add_staff_break(
    staff_id: int,
    payload: StaffBreakIn,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(select(Staff).where(Staff.id == staff_id))
    if not res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Stylist not found")

    br = StaffBreak(
        staff_id=staff_id,
        start_at=ensure_utc(payload.start_at),
        end_at=ensure_utc(payload.end_at),
        reason=payload.reason,
    )
    db.add(br)
    await db.commit()
    await db.refresh(br)
    return StaffBreakOut.model_validate(br)


@router.delete("/staff/breaks/{break_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_staff_break(
    break_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    await db.execute(delete(StaffBreak).where(StaffBreak.id == break_id))
    await db.commit()


# --- Customer CRM ---
@router.get("/customers", response_model=list[CustomerCRMOut])
async def list_customers_crm(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(
        select(Customer)
        .options(
            selectinload(Customer.user),
            selectinload(Customer.appointments),
            selectinload(Customer.loyalty_entries),
        )
        .order_by(Customer.id)
    )
    out: list[CustomerCRMOut] = []
    for c in res.scalars().all():
        valid_visits = [a for a in c.appointments if a.status in ("confirmed", "completed")]
        last_visit = max((ensure_utc(a.start_at) for a in valid_visits), default=None)
        pts = sum(lp.points for lp in c.loyalty_entries)
        out.append(
            CustomerCRMOut(
                id=c.id,
                user_id=c.user_id,
                name=c.user.name if c.user else c.guest_name,
                email=c.user.email if c.user else c.guest_email,
                phone=c.phone,
                internal_notes=c.internal_notes,
                marketing_consent=c.marketing_consent,
                consultation_profile=c.consultation_profile,
                total_visits=len(valid_visits),
                is_repeat_client=len(valid_visits) >= 2,
                loyalty_points=max(0, pts),
                last_visit_at=last_visit,
            )
        )
    return out


@router.patch("/customers/{customer_id}/notes", response_model=CustomerCRMOut)
async def update_customer_notes(
    customer_id: int,
    payload: CustomerNoteUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(
        select(Customer)
        .options(selectinload(Customer.user), selectinload(Customer.appointments), selectinload(Customer.loyalty_entries))
        .where(Customer.id == customer_id)
    )
    c = res.scalar_one_or_none()
    if not c:
        raise HTTPException(status_code=404, detail="Customer not found")
    c.internal_notes = payload.internal_notes
    await db.commit()

    valid_visits = [a for a in c.appointments if a.status in ("confirmed", "completed")]
    last_visit = max((ensure_utc(a.start_at) for a in valid_visits), default=None)
    pts = sum(lp.points for lp in c.loyalty_entries)
    return CustomerCRMOut(
        id=c.id,
        user_id=c.user_id,
        name=c.user.name if c.user else c.guest_name,
        email=c.user.email if c.user else c.guest_email,
        phone=c.phone,
        internal_notes=c.internal_notes,
        marketing_consent=c.marketing_consent,
        consultation_profile=c.consultation_profile,
        total_visits=len(valid_visits),
        is_repeat_client=len(valid_visits) >= 2,
        loyalty_points=max(0, pts),
        last_visit_at=last_visit,
    )


@router.post("/loyalty/adjust", status_code=status.HTTP_201_CREATED)
async def adjust_customer_loyalty(
    payload: LoyaltyAdjustRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("admin")),
):
    res = await db.execute(select(Customer).where(Customer.id == payload.customer_id))
    if not res.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Customer not found")
    db.add(
        LoyaltyPoint(
            customer_id=payload.customer_id,
            points=payload.points,
            transaction_type="adjusted",
            reference_id=payload.reason,
        )
    )
    await db.commit()
    return {"status": "ok"}


# --- Reviews Moderation & Notifications ---
@router.get("/reviews", response_model=list[ReviewOut])
async def list_all_reviews_admin(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(
        select(Review)
        .options(selectinload(Review.customer).selectinload(Customer.user))
        .order_by(Review.created_at.desc())
    )
    out: list[ReviewOut] = []
    for r in res.scalars().all():
        name = r.customer.user.name if r.customer and r.customer.user else (r.customer.guest_name if r.customer else "Client")
        out.append(
            ReviewOut(
                id=r.id,
                customer_id=r.customer_id,
                customer_name=name,
                appointment_id=r.appointment_id,
                rating=r.rating,
                comment=r.comment,
                approved=r.approved,
                consent_gallery=r.consent_gallery,
                before_image_url=r.before_image_url,
                after_image_url=r.after_image_url,
                created_at=ensure_utc(r.created_at),
            )
        )
    return out


@router.patch("/reviews/{review_id}", response_model=ReviewOut)
async def moderate_review(
    review_id: int,
    payload: ReviewModerateRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(
        select(Review)
        .options(selectinload(Review.customer).selectinload(Customer.user))
        .where(Review.id == review_id)
    )
    r = res.scalar_one_or_none()
    if not r:
        raise HTTPException(status_code=404, detail="Review not found")
    r.approved = payload.approved
    if payload.consent_gallery is not None:
        r.consent_gallery = payload.consent_gallery
    await db.commit()
    name = r.customer.user.name if r.customer and r.customer.user else (r.customer.guest_name if r.customer else "Client")
    return ReviewOut(
        id=r.id,
        customer_id=r.customer_id,
        customer_name=name,
        appointment_id=r.appointment_id,
        rating=r.rating,
        comment=r.comment,
        approved=r.approved,
        consent_gallery=r.consent_gallery,
        before_image_url=r.before_image_url,
        after_image_url=r.after_image_url,
        created_at=ensure_utc(r.created_at),
    )


@router.post("/appointments/{appointment_id}/send-reminder", response_model=list[NotificationLogOut])
async def trigger_24h_reminder(
    appointment_id: int,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(select(Appointment).where(Appointment.id == appointment_id))
    appt = res.scalar_one_or_none()
    if not appt:
        raise HTTPException(status_code=404, detail="Appointment not found")
    logs = await send_24h_reminder(db, appt)
    await db.commit()
    for l in logs:
        await db.refresh(l)
    return [NotificationLogOut.model_validate(l) for l in logs]


@router.get("/notifications", response_model=list[NotificationLogOut])
async def list_notification_logs(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_roles("staff", "admin")),
):
    res = await db.execute(select(NotificationLog).order_by(NotificationLog.sent_at.desc()).limit(50))
    return [NotificationLogOut.model_validate(n) for n in res.scalars().all()]
