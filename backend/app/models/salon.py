from datetime import datetime, time, timezone
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    Time,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="customer")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    customer_profile: Mapped["Customer | None"] = relationship(back_populates="user", uselist=False)
    staff_profile: Mapped["Staff | None"] = relationship(back_populates="user", uselist=False)

    __table_args__ = (
        CheckConstraint("role IN ('customer', 'staff', 'admin')", name="ck_users_role"),
    )


class Customer(Base):
    __tablename__ = "customers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), unique=True, nullable=True)
    phone: Mapped[str] = mapped_column(String(30), nullable=False, default="")
    internal_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    marketing_consent: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    consultation_profile: Mapped[str] = mapped_column(Text, nullable=False, default="{}")
    guest_name: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    guest_email: Mapped[str] = mapped_column(String(255), nullable=False, default="")

    user: Mapped["User | None"] = relationship(back_populates="customer_profile")
    appointments: Mapped[list["Appointment"]] = relationship(back_populates="customer")
    reviews: Mapped[list["Review"]] = relationship(back_populates="customer")
    loyalty_entries: Mapped[list["LoyaltyPoint"]] = relationship(back_populates="customer")
    notification_logs: Mapped[list["NotificationLog"]] = relationship(back_populates="customer")


class Service(Base):
    __tablename__ = "services"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(140), nullable=False)
    category: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    gender: Mapped[str] = mapped_column(String(16), nullable=False, default="women", server_default="women", index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    duration_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    image_url: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    staff_links: Mapped[list["StaffService"]] = relationship(back_populates="service", cascade="all, delete-orphan")


class Staff(Base):
    __tablename__ = "staff"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), unique=True, nullable=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    gender: Mapped[str] = mapped_column(String(16), nullable=False, default="female", server_default="female")
    bio: Mapped[str] = mapped_column(Text, nullable=False, default="")
    specialty: Mapped[str] = mapped_column(String(180), nullable=False, default="")
    avatar_url: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)

    user: Mapped["User | None"] = relationship(back_populates="staff_profile")
    service_links: Mapped[list["StaffService"]] = relationship(back_populates="staff", cascade="all, delete-orphan")
    hours: Mapped[list["StaffHour"]] = relationship(back_populates="staff", cascade="all, delete-orphan")
    breaks: Mapped[list["StaffBreak"]] = relationship(back_populates="staff", cascade="all, delete-orphan")
    appointments: Mapped[list["Appointment"]] = relationship(back_populates="staff")


class StaffService(Base):
    __tablename__ = "staff_services"

    staff_id: Mapped[int] = mapped_column(ForeignKey("staff.id", ondelete="CASCADE"), primary_key=True)
    service_id: Mapped[int] = mapped_column(ForeignKey("services.id", ondelete="CASCADE"), primary_key=True)

    staff: Mapped["Staff"] = relationship(back_populates="service_links")
    service: Mapped["Service"] = relationship(back_populates="staff_links")


class StaffHour(Base):
    __tablename__ = "staff_hours"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    staff_id: Mapped[int] = mapped_column(ForeignKey("staff.id", ondelete="CASCADE"), nullable=False, index=True)
    weekday: Mapped[int] = mapped_column(Integer, nullable=False)  # 0=Monday .. 6=Sunday
    start_time: Mapped[time] = mapped_column(Time, nullable=False)
    end_time: Mapped[time] = mapped_column(Time, nullable=False)

    staff: Mapped["Staff"] = relationship(back_populates="hours")

    __table_args__ = (
        CheckConstraint("weekday >= 0 AND weekday <= 6", name="ck_staff_hours_weekday"),
        UniqueConstraint("staff_id", "weekday", name="uq_staff_hours_staff_weekday"),
    )


class StaffBreak(Base):
    __tablename__ = "staff_breaks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    staff_id: Mapped[int] = mapped_column(ForeignKey("staff.id", ondelete="CASCADE"), nullable=False, index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    reason: Mapped[str] = mapped_column(String(255), nullable=False, default="Personal break")

    staff: Mapped["Staff"] = relationship(back_populates="breaks")


class Appointment(Base):
    __tablename__ = "appointments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    booking_ref: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id", ondelete="CASCADE"), nullable=False, index=True)
    staff_id: Mapped[int] = mapped_column(ForeignKey("staff.id", ondelete="RESTRICT"), nullable=False, index=True)
    service_id: Mapped[int] = mapped_column(ForeignKey("services.id", ondelete="RESTRICT"), nullable=False)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="confirmed")
    consultation_notes: Mapped[str] = mapped_column(Text, nullable=False, default="")
    total_price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False, default=Decimal("0.00"))
    reminder_consent: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    customer: Mapped["Customer"] = relationship(back_populates="appointments")
    staff: Mapped["Staff"] = relationship(back_populates="appointments")
    service: Mapped["Service"] = relationship()
    extra_services: Mapped[list["AppointmentService"]] = relationship(
        back_populates="appointment", cascade="all, delete-orphan"
    )
    payments: Mapped[list["Payment"]] = relationship(back_populates="appointment", cascade="all, delete-orphan")
    audit_logs: Mapped[list["BookingAuditLog"]] = relationship(back_populates="appointment", cascade="all, delete-orphan")

    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')",
            name="ck_appointments_status",
        ),
        Index("ix_appointments_staff_window", "staff_id", "start_at", "end_at"),
    )


class AppointmentService(Base):
    __tablename__ = "appointment_services"

    appointment_id: Mapped[int] = mapped_column(ForeignKey("appointments.id", ondelete="CASCADE"), primary_key=True)
    service_id: Mapped[int] = mapped_column(ForeignKey("services.id", ondelete="RESTRICT"), primary_key=True)
    price_snapshot: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    duration_snapshot: Mapped[int] = mapped_column(Integer, nullable=False)

    appointment: Mapped["Appointment"] = relationship(back_populates="extra_services")
    service: Mapped["Service"] = relationship()


class Payment(Base):
    __tablename__ = "payments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    appointment_id: Mapped[int] = mapped_column(ForeignKey("appointments.id", ondelete="CASCADE"), nullable=False, index=True)
    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="pending")
    provider_reference: Mapped[str] = mapped_column(String(120), nullable=False, default="")
    razorpay_order_id: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    razorpay_payment_id: Mapped[str | None] = mapped_column(String(120), nullable=True, index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    appointment: Mapped["Appointment"] = relationship(back_populates="payments")

    __table_args__ = (
        CheckConstraint("status IN ('pending', 'paid', 'refunded', 'failed')", name="ck_payments_status"),
    )


class Review(Base):
    __tablename__ = "reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id", ondelete="CASCADE"), nullable=False)
    appointment_id: Mapped[int | None] = mapped_column(ForeignKey("appointments.id", ondelete="SET NULL"), nullable=True)
    rating: Mapped[int] = mapped_column(Integer, nullable=False)
    comment: Mapped[str] = mapped_column(Text, nullable=False)
    approved: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    consent_gallery: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    before_image_url: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    after_image_url: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    customer: Mapped["Customer"] = relationship(back_populates="reviews")

    __table_args__ = (
        CheckConstraint("rating >= 1 AND rating <= 5", name="ck_reviews_rating"),
    )


class LoyaltyPoint(Base):
    __tablename__ = "loyalty_points"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id", ondelete="CASCADE"), nullable=False, index=True)
    points: Mapped[int] = mapped_column(Integer, nullable=False)
    transaction_type: Mapped[str] = mapped_column(String(24), nullable=False)
    reference_id: Mapped[str] = mapped_column(String(80), nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    customer: Mapped["Customer"] = relationship(back_populates="loyalty_entries")

    __table_args__ = (
        CheckConstraint("transaction_type IN ('earned', 'redeemed', 'adjusted')", name="ck_loyalty_tx_type"),
    )


class GiftCard(Base):
    __tablename__ = "gift_cards"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    purchaser_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    recipient_email: Mapped[str] = mapped_column(String(255), nullable=False)
    initial_balance: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    remaining_balance: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)


class BookingAuditLog(Base):
    __tablename__ = "booking_audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    appointment_id: Mapped[int] = mapped_column(ForeignKey("appointments.id", ondelete="CASCADE"), nullable=False, index=True)
    changed_by_user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    old_status: Mapped[str] = mapped_column(String(24), nullable=False)
    new_status: Mapped[str] = mapped_column(String(24), nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    appointment: Mapped["Appointment"] = relationship(back_populates="audit_logs")


class CancellationPolicy(Base):
    __tablename__ = "cancellation_policies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    min_hours_notice: Mapped[int] = mapped_column(Integer, nullable=False, default=12)
    fee_percentage: Mapped[int] = mapped_column(Integer, nullable=False, default=25)
    policy_text: Mapped[str] = mapped_column(Text, nullable=False)


class NotificationLog(Base):
    __tablename__ = "notification_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    customer_id: Mapped[int] = mapped_column(ForeignKey("customers.id", ondelete="CASCADE"), nullable=False, index=True)
    appointment_id: Mapped[int | None] = mapped_column(ForeignKey("appointments.id", ondelete="SET NULL"), nullable=True)
    channel: Mapped[str] = mapped_column(String(24), nullable=False)
    type: Mapped[str] = mapped_column(String(32), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="sent")
    sent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    customer: Mapped["Customer"] = relationship(back_populates="notification_logs")

    __table_args__ = (
        CheckConstraint("channel IN ('email', 'whatsapp')", name="ck_notification_channel"),
        CheckConstraint("type IN ('confirmation', 'reminder', 'review_request')", name="ck_notification_type"),
    )


class SalonSetting(Base):
    __tablename__ = "salon_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    require_manual_approval: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    slot_interval_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    loyalty_points_per_100: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
