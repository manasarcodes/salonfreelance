import json
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_current_user, get_optional_user
from app.models.salon import CancellationPolicy, Customer, Review, Service, Staff, StaffService, User
from app.schemas.salon import (
    AvailableSlot,
    CancellationPolicyOut,
    ConsultationQuizOut,
    ConsultationQuizPayload,
    DayAvailabilitySummary,
    ReviewOut,
    ServiceDetailOut,
    ServiceOut,
    StaffBriefOut,
    StaffHourOut,
    StaffOut,
)
from app.services.availability import compute_available_slots, compute_month_availability, ensure_utc

router = APIRouter(prefix="/api", tags=["Catalog & Availability"])


def _parse_service_ids(service_ids: str) -> list[int]:
    try:
        parsed = [int(x.strip()) for x in service_ids.split(",") if x.strip()]
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="service_ids must be comma-separated integers") from exc
    if not parsed:
        raise HTTPException(status_code=400, detail="At least one service_id is required")
    return parsed


@router.get("/services", response_model=list[ServiceOut])
async def list_services(
    category: str | None = None,
    gender: str | None = None,
    active_only: bool = True,
    db: AsyncSession = Depends(get_db),
):
    query = select(Service)
    if active_only:
        query = query.where(Service.active.is_(True))
    if gender and gender.lower() in ("women", "men"):
        query = query.where(Service.gender.in_([gender.lower(), "unisex"]))
    if category and category.lower() != "all":
        query = query.where(Service.category.ilike(category.strip()))
    res = await db.execute(query.order_by(Service.id))
    return [ServiceOut.model_validate(s) for s in res.scalars().all()]


@router.get("/services/{service_id}", response_model=ServiceDetailOut)
async def get_service_detail(service_id: int, db: AsyncSession = Depends(get_db)):
    res = await db.execute(
        select(Service)
        .options(selectinload(Service.staff_links).selectinload(StaffService.staff))
        .where(Service.id == service_id)
    )
    service = res.scalar_one_or_none()
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")

    stylists = [
        StaffBriefOut.model_validate(link.staff)
        for link in service.staff_links
        if link.staff and link.staff.active
    ]
    base = ServiceOut.model_validate(service)
    return ServiceDetailOut(**base.model_dump(), stylists=stylists)


@router.get("/staff", response_model=list[StaffOut])
async def list_staff(
    active_only: bool = True,
    gender: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    query = select(Staff).options(selectinload(Staff.service_links), selectinload(Staff.hours))
    if active_only:
        query = query.where(Staff.active.is_(True))
    if gender and gender.lower() in ("female", "male"):
        query = query.where(Staff.gender.in_([gender.lower(), "unisex"]))
    res = await db.execute(query.order_by(Staff.id))
    out: list[StaffOut] = []
    for member in res.scalars().all():
        out.append(
            StaffOut(
                id=member.id,
                user_id=member.user_id,
                name=member.name,
                gender=member.gender,
                bio=member.bio,
                specialty=member.specialty,
                avatar_url=member.avatar_url,
                active=member.active,
                service_ids=[link.service_id for link in member.service_links],
                hours=[StaffHourOut.model_validate(h) for h in sorted(member.hours, key=lambda x: x.weekday)],
            )
        )
    return out


@router.get("/appointments/available-slots", response_model=list[AvailableSlot])
@router.get("/availability/slots", response_model=list[AvailableSlot])
async def get_available_slots(
    date_str: date = Query(..., alias="date"),
    service_ids: str = Query(..., description="Comma-separated service IDs"),
    staff_id: int | None = None,
    include_unavailable: bool = False,
    db: AsyncSession = Depends(get_db),
):
    parsed_ids = _parse_service_ids(service_ids)
    return await compute_available_slots(
        db,
        target_date=date_str,
        service_ids=parsed_ids,
        staff_id=staff_id,
        include_unavailable=include_unavailable,
    )


@router.get("/availability/calendar", response_model=list[DayAvailabilitySummary])
async def get_calendar_availability(
    year: int = Query(..., ge=2024, le=2035),
    month: int = Query(..., ge=1, le=12),
    service_ids: str = Query(...),
    staff_id: int | None = None,
    db: AsyncSession = Depends(get_db),
):
    parsed_ids = _parse_service_ids(service_ids)
    return await compute_month_availability(db, year=year, month=month, service_ids=parsed_ids, staff_id=staff_id)


@router.get("/policies/cancellation", response_model=CancellationPolicyOut)
async def get_cancellation_policy(db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(CancellationPolicy).limit(1))
    policy = res.scalar_one_or_none()
    if not policy:
        return CancellationPolicyOut(
            id=0,
            min_hours_notice=12,
            fee_percentage=25,
            policy_text="Appointments may be rescheduled or cancelled free of charge up to 12 hours prior to your visit.",
        )
    return CancellationPolicyOut.model_validate(policy)


@router.get("/reviews", response_model=list[ReviewOut])
async def list_public_reviews(
    gallery_only: bool = False,
    category: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(Review)
        .options(selectinload(Review.customer).selectinload(Customer.user))
        .where(Review.approved.is_(True))
        .order_by(Review.created_at.desc())
    )
    if gallery_only:
        query = query.where(
            and_(
                Review.consent_gallery.is_(True),
                Review.after_image_url != "",
            )
        )
    res = await db.execute(query)
    reviews = list(res.scalars().all())

    # Resolve appointment service category cleanly if linked
    from app.models.salon import Appointment

    appt_ids = [r.appointment_id for r in reviews if r.appointment_id is not None]
    appt_categories: dict[int, str] = {}
    if appt_ids:
        appt_res = await db.execute(
            select(Appointment).options(selectinload(Appointment.service)).where(Appointment.id.in_(appt_ids))
        )
        for ap in appt_res.scalars().all():
            if ap.service:
                appt_categories[ap.id] = ap.service.category

    result: list[ReviewOut] = []
    for r in reviews:
        svc_cat = appt_categories.get(r.appointment_id or -1, "Hair")
        if category and category.lower() != "all" and svc_cat.lower() != category.lower():
            continue
        name = r.customer.user.name if r.customer and r.customer.user else (r.customer.guest_name if r.customer else "Verified Client")
        result.append(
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
                service_category=svc_cat,
                created_at=ensure_utc(r.created_at),
            )
        )
    return result


@router.post("/consultation/quiz", response_model=ConsultationQuizOut)
async def submit_consultation_quiz(
    payload: ConsultationQuizPayload,
    db: AsyncSession = Depends(get_db),
    current_user: User | None = Depends(get_optional_user),
):
    if current_user:
        cust_res = await db.execute(select(Customer).where(Customer.user_id == current_user.id))
        customer = cust_res.scalar_one_or_none()
        if customer:
            customer.consultation_profile = json.dumps(payload.model_dump())
            await db.commit()

    # Recommend active services matching preferred categories or concerns
    svc_res = await db.execute(select(Service).where(Service.active.is_(True)).order_by(Service.id))
    all_services = list(svc_res.scalars().all())
    preferred = {c.lower() for c in payload.preferred_categories}
    if preferred:
        matched = [s for s in all_services if s.category.lower() in preferred]
    else:
        matched = all_services[:3]
    if not matched:
        matched = all_services[:3]

    return ConsultationQuizOut(
        **payload.model_dump(),
        recommended_services=[ServiceOut.model_validate(s) for s in matched[:4]],
    )


@router.get("/consultation/quiz", response_model=ConsultationQuizOut)
async def get_my_consultation_quiz(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    cust_res = await db.execute(select(Customer).where(Customer.user_id == current_user.id))
    customer = cust_res.scalar_one_or_none()
    data: dict = {}
    if customer and customer.consultation_profile:
        try:
            data = json.loads(customer.consultation_profile)
        except json.JSONDecodeError:
            data = {}

    quiz = ConsultationQuizPayload(**data) if data else ConsultationQuizPayload()
    svc_res = await db.execute(select(Service).where(Service.active.is_(True)).order_by(Service.id))
    all_services = list(svc_res.scalars().all())
    preferred = {c.lower() for c in quiz.preferred_categories}
    matched = [s for s in all_services if s.category.lower() in preferred] if preferred else all_services[:3]
    return ConsultationQuizOut(
        **quiz.model_dump(),
        recommended_services=[ServiceOut.model_validate(s) for s in (matched or all_services[:3])[:4]],
    )
