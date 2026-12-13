from datetime import datetime, timezone
import logging

from sqlalchemy import and_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.models.salon import Appointment, LoyaltyPoint, NotificationLog, SalonSetting
from app.services.availability import ensure_utc

logger = logging.getLogger(__name__)


async def log_and_dispatch_confirmation(appointment_id: int) -> None:
    """Background task stub for sending booking confirmation via Email & WhatsApp."""
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(Appointment).where(Appointment.id == appointment_id))
        appt = res.scalar_one_or_none()
        if not appt:
            return

        channels = ["email"]
        if appt.reminder_consent:
            channels.append("whatsapp")

        for channel in channels:
            log_entry = NotificationLog(
                customer_id=appt.customer_id,
                appointment_id=appt.id,
                channel=channel,
                type="confirmation",
                status="sent",
                sent_at=datetime.now(timezone.utc),
            )
            db.add(log_entry)
            logger.info("[Notification] %s confirmation queued for appointment %s", channel, appt.booking_ref)

        await db.commit()


async def send_24h_reminder(db: AsyncSession, appointment: Appointment) -> list[NotificationLog]:
    """Send 24-hour reminder respecting customer reminder consent."""
    created: list[NotificationLog] = []
    if not appointment.reminder_consent:
        logger.info("Skipping 24h reminder for %s (consent not granted)", appointment.booking_ref)
        return created

    for channel in ("email", "whatsapp"):
        entry = NotificationLog(
            customer_id=appointment.customer_id,
            appointment_id=appointment.id,
            channel=channel,
            type="reminder",
            status="sent",
            sent_at=datetime.now(timezone.utc),
        )
        db.add(entry)
        created.append(entry)
    return created


async def log_and_dispatch_review_request(appointment_id: int) -> None:
    """Background task stub for post-visit review request."""
    async with AsyncSessionLocal() as db:
        res = await db.execute(select(Appointment).where(Appointment.id == appointment_id))
        appt = res.scalar_one_or_none()
        if not appt:
            return

        entry = NotificationLog(
            customer_id=appt.customer_id,
            appointment_id=appt.id,
            channel="email",
            type="review_request",
            status="sent",
            sent_at=datetime.now(timezone.utc),
        )
        db.add(entry)
        await db.commit()
        logger.info("[Notification] Post-visit review request logged for %s", appt.booking_ref)


async def award_loyalty_points_for_completion(db: AsyncSession, appointment: Appointment) -> int:
    """Idempotently award loyalty points when an appointment completes."""
    ref_id = f"appt:{appointment.id}"
    existing = await db.execute(
        select(LoyaltyPoint).where(
            and_(
                LoyaltyPoint.customer_id == appointment.customer_id,
                LoyaltyPoint.reference_id == ref_id,
                LoyaltyPoint.transaction_type == "earned",
            )
        )
    )
    if existing.scalar_one_or_none() is not None:
        return 0

    setting_res = await db.execute(select(SalonSetting).limit(1))
    setting = setting_res.scalar_one_or_none()
    pts_per_100 = setting.loyalty_points_per_100 if setting else 10

    earned_points = max(10, int((float(appointment.total_price) // 100) * pts_per_100))
    db.add(
        LoyaltyPoint(
            customer_id=appointment.customer_id,
            points=earned_points,
            transaction_type="earned",
            reference_id=ref_id,
        )
    )
    return earned_points


def generate_ics_content(
    booking_ref: str,
    service_summary: str,
    staff_name: str,
    start_at: datetime,
    end_at: datetime,
    salon_name: str = "BEAUTY · SKIN · HAIR · YOU",
    salon_location: str = "42 Atelier Row, Indiranagar, Bengaluru 560038",
) -> str:
    start_utc = ensure_utc(start_at).strftime("%Y%m%dT%H%M%SZ")
    end_utc = ensure_utc(end_at).strftime("%Y%m%dT%H%M%SZ")
    now_utc = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")

    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//WhiteLabelSalon//BookingEngine//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        f"UID:{booking_ref}@atelier-salon.local",
        f"DTSTAMP:{now_utc}",
        f"DTSTART:{start_utc}",
        f"DTEND:{end_utc}",
        f"SUMMARY:{salon_name} — {service_summary}",
        f"DESCRIPTION:Booking Reference: {booking_ref}\\nStylist: {staff_name}\\nTreatment: {service_summary}",
        f"LOCATION:{salon_location}",
        "STATUS:CONFIRMED",
        "END:VEVENT",
        "END:VCALENDAR",
    ]
    return "\r\n".join(lines)
