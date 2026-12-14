from calendar import monthrange
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.salon import Appointment, SalonSetting, Service, Staff, StaffBreak, StaffHour, StaffService
from app.schemas.salon import AvailableSlot, DayAvailabilitySummary

SALON_TZ = ZoneInfo("Asia/Kolkata")


def ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def local_dt_to_utc(d: date, t: time) -> datetime:
    return datetime.combine(d, t, tzinfo=SALON_TZ).astimezone(timezone.utc)


def utc_to_local(dt: datetime) -> datetime:
    return ensure_utc(dt).astimezone(SALON_TZ)


async def get_eligible_staff_for_services(
    db: AsyncSession, service_ids: list[int], staff_id: int | None = None
) -> list[Staff]:
    query = (
        select(Staff)
        .options(selectinload(Staff.service_links), selectinload(Staff.hours))
        .where(Staff.active.is_(True))
    )
    if staff_id is not None:
        query = query.where(Staff.id == staff_id)

    result = await db.execute(query.order_by(Staff.id))
    candidates = list(result.scalars().all())
    required = set(service_ids)
    return [
        member
        for member in candidates
        if required.issubset({link.service_id for link in member.service_links})
    ]


async def is_staff_available_for_window(
    db: AsyncSession,
    staff_id: int,
    start_at: datetime,
    end_at: datetime,
    exclude_appointment_id: int | None = None,
) -> tuple[bool, str]:
    """Verify staff hours, breaks, and active appointments for a UTC window."""
    start_utc = ensure_utc(start_at)
    end_utc = ensure_utc(end_at)
    if end_utc <= start_utc:
        return False, "Invalid appointment time window"

    local_start = utc_to_local(start_utc)
    local_end = utc_to_local(end_utc)
    if local_start.date() != local_end.date():
        # Handle midnight edge case when end_time == 00:00 next day vs crossing days
        if not (local_end.time() == time(0, 0) and local_end.date() == local_start.date() + timedelta(days=1)):
            return False, "Appointment cannot span across multiple days"

    weekday = local_start.weekday()
    hour_res = await db.execute(
        select(StaffHour).where(and_(StaffHour.staff_id == staff_id, StaffHour.weekday == weekday))
    )
    staff_hour = hour_res.scalar_one_or_none()
    if not staff_hour:
        return False, "Stylist is not scheduled to work on this day"

    shift_start = local_dt_to_utc(local_start.date(), staff_hour.start_time)
    shift_end = local_dt_to_utc(local_start.date(), staff_hour.end_time)
    if start_utc < shift_start or end_utc > shift_end:
        return False, "Selected time is outside stylist working hours"

    setting_res = await db.execute(select(SalonSetting).limit(1))
    setting = setting_res.scalar_one_or_none()
    step_minutes = max(1, setting.slot_interval_minutes if setting else 30)
    if (start_utc - shift_start).total_seconds() % (step_minutes * 60) != 0:
        return False, "Selected time does not match an available appointment slot"

    break_res = await db.execute(
        select(StaffBreak).where(
            and_(
                StaffBreak.staff_id == staff_id,
                StaffBreak.start_at < end_utc,
                StaffBreak.end_at > start_utc,
            )
        )
    )
    if break_res.scalars().first() is not None:
        return False, "Stylist has a scheduled break or day off during this window"

    appt_query = select(Appointment).where(
        and_(
            Appointment.staff_id == staff_id,
            Appointment.status.in_(["pending", "confirmed"]),
            Appointment.start_at < end_utc,
            Appointment.end_at > start_utc,
        )
    )
    if exclude_appointment_id is not None:
        appt_query = appt_query.where(Appointment.id != exclude_appointment_id)

    appt_res = await db.execute(appt_query)
    if appt_res.scalars().first() is not None:
        return False, "Time slot conflicts with an existing appointment"

    return True, ""


async def compute_available_slots(
    db: AsyncSession,
    target_date: date,
    service_ids: list[int],
    staff_id: int | None = None,
    ignore_past: bool = True,
    include_unavailable: bool = False,
) -> list[AvailableSlot]:
    if not service_ids:
        return []

    services_res = await db.execute(
        select(Service).where(and_(Service.id.in_(service_ids), Service.active.is_(True)))
    )
    services = list(services_res.scalars().all())
    if len(services) != len(set(service_ids)):
        return []

    total_duration = sum(s.duration_minutes for s in services)
    if total_duration <= 0:
        return []

    setting_res = await db.execute(select(SalonSetting).limit(1))
    setting = setting_res.scalar_one_or_none()
    step_minutes = max(1, setting.slot_interval_minutes if setting else 30)

    eligible_staff = await get_eligible_staff_for_services(db, service_ids, staff_id=staff_id)
    if not eligible_staff:
        return []

    weekday = target_date.weekday()
    day_start_utc = local_dt_to_utc(target_date, time(0, 0))
    day_end_utc = day_start_utc + timedelta(days=1)
    now_utc = datetime.now(timezone.utc)

    staff_ids = [s.id for s in eligible_staff]

    breaks_res = await db.execute(
        select(StaffBreak).where(
            and_(
                StaffBreak.staff_id.in_(staff_ids),
                StaffBreak.start_at < day_end_utc,
                StaffBreak.end_at > day_start_utc,
            )
        )
    )
    breaks_by_staff: dict[int, list[tuple[datetime, datetime]]] = {sid: [] for sid in staff_ids}
    for br in breaks_res.scalars().all():
        breaks_by_staff[br.staff_id].append((ensure_utc(br.start_at), ensure_utc(br.end_at)))

    appts_res = await db.execute(
        select(Appointment).where(
            and_(
                Appointment.staff_id.in_(staff_ids),
                Appointment.status.in_(["pending", "confirmed"]),
                Appointment.start_at < day_end_utc,
                Appointment.end_at > day_start_utc,
            )
        )
    )
    appointments_by_staff: dict[int, list[tuple[datetime, datetime]]] = {
        sid: [] for sid in staff_ids
    }
    for ap in appts_res.scalars().all():
        appointments_by_staff[ap.staff_id].append(
            (ensure_utc(ap.start_at), ensure_utc(ap.end_at))
        )

    slots_by_start: dict[datetime, AvailableSlot] = {}
    duration_delta = timedelta(minutes=total_duration)
    step_delta = timedelta(minutes=step_minutes)

    for member in eligible_staff:
        hour_for_day = next((h for h in member.hours if h.weekday == weekday), None)
        if not hour_for_day:
            continue

        shift_start = local_dt_to_utc(target_date, hour_for_day.start_time)
        shift_end = local_dt_to_utc(target_date, hour_for_day.end_time)
        staff_breaks = breaks_by_staff[member.id]
        staff_appointments = appointments_by_staff[member.id]

        cursor = shift_start
        while cursor + duration_delta <= shift_end:
            slot_end = cursor + duration_delta
            if ignore_past and cursor <= now_utc:
                cursor += step_delta
                continue

            has_appointment_conflict = any(
                a_start < slot_end and a_end > cursor for a_start, a_end in staff_appointments
            )
            has_break_conflict = any(
                b_start < slot_end and b_end > cursor for b_start, b_end in staff_breaks
            )
            is_available = not has_appointment_conflict and not has_break_conflict
            if is_available or include_unavailable:
                local_start = utc_to_local(cursor)
                candidate = AvailableSlot(
                    start_at=local_start,
                    end_at=utc_to_local(slot_end),
                    staff_id=member.id,
                    staff_name=member.name,
                    label=local_start.strftime("%I:%M %p").lstrip("0"),
                    available=is_available,
                    status=(
                        "available"
                        if is_available
                        else "booked"
                        if has_appointment_conflict
                        else "unavailable"
                    ),
                )
                previous = slots_by_start.get(cursor)
                priority = {"unavailable": 0, "booked": 1, "available": 2}
                if previous is None or priority[candidate.status] > priority[previous.status]:
                    slots_by_start[cursor] = candidate
            cursor += step_delta

    return [
        slots_by_start[k]
        for k in sorted(slots_by_start)
        if include_unavailable or slots_by_start[k].available
    ]


async def compute_month_availability(
    db: AsyncSession,
    year: int,
    month: int,
    service_ids: list[int],
    staff_id: int | None = None,
) -> list[DayAvailabilitySummary]:
    _, days_in_month = monthrange(year, month)
    today_local = datetime.now(SALON_TZ).date()
    summaries: list[DayAvailabilitySummary] = []

    for day_num in range(1, days_in_month + 1):
        d = date(year, month, day_num)
        if d < today_local:
            summaries.append(DayAvailabilitySummary(date=d.isoformat(), has_slots=False, slot_count=0))
            continue
        slots = await compute_available_slots(db, d, service_ids, staff_id=staff_id, ignore_past=True)
        summaries.append(
            DayAvailabilitySummary(date=d.isoformat(), has_slots=len(slots) > 0, slot_count=len(slots))
        )
    return summaries
