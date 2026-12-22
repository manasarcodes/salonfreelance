from datetime import datetime, time
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator


# --- Auth ---
class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(default="", max_length=30)
    email: EmailStr | None = None
    password: str = Field(min_length=6, max_length=128)
    marketing_consent: bool = False

    @model_validator(mode="after")
    def require_phone_or_email(self):
        digits = "".join(ch for ch in self.phone if ch.isdigit())
        if not self.email and len(digits) < 6:
            raise ValueError("Please provide a valid phone number")
        return self


class LoginRequest(BaseModel):
    email: EmailStr | None = None
    phone: str | None = None
    password: str

    @model_validator(mode="after")
    def require_identifier(self):
        if not self.email and not (self.phone and self.phone.strip()):
            raise ValueError("Phone number or email is required")
        return self


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str
    created_at: datetime


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# --- Services ---
class ServiceBase(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    category: str = Field(min_length=2, max_length=60)
    gender: Literal["women", "men", "unisex"] = "women"
    description: str = ""
    price: Decimal = Field(gt=0)
    duration_minutes: int = Field(ge=15, le=480)
    image_url: str = ""
    active: bool = True


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=140)
    category: str | None = Field(default=None, min_length=2, max_length=60)
    gender: Literal["women", "men", "unisex"] | None = None
    description: str | None = None
    price: Decimal | None = Field(default=None, gt=0)
    duration_minutes: int | None = Field(default=None, ge=15, le=480)
    image_url: str | None = None
    active: bool | None = None


class ServiceOut(ServiceBase):
    model_config = ConfigDict(from_attributes=True)
    id: int


class StaffBriefOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    gender: str = "female"
    specialty: str
    avatar_url: str
    active: bool


class ServiceDetailOut(ServiceOut):
    stylists: list[StaffBriefOut] = []


# --- Staff ---
class StaffHourIn(BaseModel):
    weekday: int = Field(ge=0, le=6)
    start_time: time
    end_time: time

    @model_validator(mode="after")
    def validate_window(self):
        if self.end_time <= self.start_time:
            raise ValueError("end_time must be after start_time")
        return self


class StaffHourOut(StaffHourIn):
    model_config = ConfigDict(from_attributes=True)
    id: int


class StaffBreakIn(BaseModel):
    start_at: datetime
    end_at: datetime
    reason: str = Field(default="Personal break", max_length=255)

    @model_validator(mode="after")
    def validate_window(self):
        if self.end_at <= self.start_at:
            raise ValueError("end_at must be after start_at")
        return self


class StaffBreakOut(StaffBreakIn):
    model_config = ConfigDict(from_attributes=True)
    id: int
    staff_id: int


class StaffCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr | None = None
    password: str | None = Field(default=None, min_length=6)
    gender: Literal["female", "male", "unisex"] = "female"
    bio: str = ""
    specialty: str = ""
    avatar_url: str = ""
    active: bool = True
    service_ids: list[int] = []
    hours: list[StaffHourIn] = []


class StaffUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    gender: Literal["female", "male", "unisex"] | None = None
    bio: str | None = None
    specialty: str | None = None
    avatar_url: str | None = None
    active: bool | None = None
    service_ids: list[int] | None = None


class StaffOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    user_id: int | None
    name: str
    gender: str = "female"
    bio: str
    specialty: str
    avatar_url: str
    active: bool
    service_ids: list[int] = []
    hours: list[StaffHourOut] = []


# --- Availability ---
class AvailableSlot(BaseModel):
    start_at: datetime
    end_at: datetime
    staff_id: int
    staff_name: str
    label: str


class DayAvailabilitySummary(BaseModel):
    date: str
    has_slots: bool
    slot_count: int


# --- Consultation Quiz ---
class ConsultationQuizPayload(BaseModel):
    hair_type: str = ""
    skin_type: str = ""
    desired_look: str = ""
    concerns: list[str] = []
    preferred_categories: list[str] = []
    notes: str = ""


class ConsultationQuizOut(ConsultationQuizPayload):
    recommended_services: list[ServiceOut] = []


# --- Bookings & Payments ---
class BookingCreate(BaseModel):
    service_id: int | None = None
    service_ids: list[int] = []
    staff_id: int | None = None  # None = Any Available
    start_at: datetime
    customer_name: str = Field(min_length=2, max_length=120)
    customer_phone: str = Field(min_length=6, max_length=30)
    customer_email: EmailStr
    consultation_notes: str = ""
    consultation_quiz: ConsultationQuizPayload | None = None
    reminder_consent: bool = True
    marketing_consent: bool = False
    gift_card_code: str | None = None
    pay_now: bool = False

    @model_validator(mode="after")
    def ensure_services(self):
        if not self.service_ids and self.service_id is None:
            raise ValueError("At least one service must be selected")
        if not self.service_ids and self.service_id is not None:
            self.service_ids = [self.service_id]
        return self


class BookingReschedule(BaseModel):
    start_at: datetime
    staff_id: int | None = None


class BookingAssignStaff(BaseModel):
    staff_id: int


class BookingStatusUpdate(BaseModel):
    status: Literal["pending", "confirmed", "completed", "cancelled", "no_show"]
    note: str | None = None


class PaymentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    appointment_id: int
    amount: Decimal
    status: str
    provider_reference: str
    razorpay_order_id: str | None = None
    razorpay_payment_id: str | None = None
    created_at: datetime


class BookingOut(BaseModel):
    id: int
    booking_ref: str
    customer_id: int
    customer_name: str
    customer_email: str
    customer_phone: str
    staff_id: int
    staff_name: str
    service_id: int
    service_name: str
    service_names: list[str]
    start_at: datetime
    end_at: datetime
    status: str
    total_price: Decimal
    consultation_notes: str
    reminder_consent: bool
    created_at: datetime
    payment: PaymentOut | None = None


class PaymentVerifyRequest(BaseModel):
    appointment_id: int | None = None
    provider_reference: str | None = None
    signature: str | None = None
    razorpay_order_id: str | None = None
    razorpay_payment_id: str | None = None
    razorpay_signature: str | None = None


class PaymentOrderRequest(BaseModel):
    appointment_id: int


class CreateOrderRequest(BaseModel):
    appointment_id: int | None = None
    amount: int | None = None
    currency: str = "INR"
    receipt: str = "lumiere_receipt"


class PaymentOrderOut(BaseModel):
    appointment_id: int | None = None
    order_id: str
    amount: int
    currency: str
    key_id: str


class StandalonePaymentVerifyOut(BaseModel):
    verified: bool
    status: str
    razorpay_order_id: str
    razorpay_payment_id: str


class PaymentWebhookPayload(BaseModel):
    provider_reference: str
    status: Literal["paid", "failed", "refunded"]
    amount: Decimal


# --- Reviews ---
class ReviewCreate(BaseModel):
    appointment_id: int | None = None
    rating: int = Field(ge=1, le=5)
    comment: str = Field(min_length=5, max_length=1000)
    consent_gallery: bool = False
    before_image_url: str = ""
    after_image_url: str = ""


class ReviewModerateRequest(BaseModel):
    approved: bool
    consent_gallery: bool | None = None


class ReviewOut(BaseModel):
    id: int
    customer_id: int
    customer_name: str
    appointment_id: int | None
    rating: int
    comment: str
    approved: bool
    consent_gallery: bool
    before_image_url: str
    after_image_url: str
    service_category: str = ""
    created_at: datetime


# --- Loyalty & Gift Cards ---
class LoyaltyEntryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    points: int
    transaction_type: str
    reference_id: str
    created_at: datetime


class LoyaltySummaryOut(BaseModel):
    total_points: int
    tier: str
    next_tier: str | None
    points_to_next_tier: int
    entries: list[LoyaltyEntryOut]


class LoyaltyRedeemRequest(BaseModel):
    points: int = Field(gt=0)
    reward_name: str = Field(min_length=2, max_length=120)


class LoyaltyAdjustRequest(BaseModel):
    customer_id: int
    points: int
    reason: str = Field(min_length=2, max_length=80)


class GiftCardPurchaseRequest(BaseModel):
    recipient_email: EmailStr
    amount: Decimal = Field(ge=250, le=50000)


class GiftCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    code: str
    recipient_email: str
    initial_balance: Decimal
    remaining_balance: Decimal
    expires_at: datetime
    active: bool
    created_at: datetime


class GiftCardBalanceOut(BaseModel):
    code: str
    remaining_balance: Decimal
    initial_balance: Decimal
    expires_at: datetime
    active: bool


# --- Policies, Settings, CRM & Admin ---
class CancellationPolicyOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    min_hours_notice: int
    fee_percentage: int
    policy_text: str


class CancellationPolicyUpdate(BaseModel):
    min_hours_notice: int = Field(ge=0, le=168)
    fee_percentage: int = Field(ge=0, le=100)
    policy_text: str = Field(min_length=5)


class SalonSettingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    require_manual_approval: bool
    slot_interval_minutes: int
    loyalty_points_per_100: int


class SalonSettingUpdate(BaseModel):
    require_manual_approval: bool | None = None
    slot_interval_minutes: int | None = Field(default=None, ge=10, le=60)
    loyalty_points_per_100: int | None = Field(default=None, ge=1, le=100)


class CustomerCRMOut(BaseModel):
    id: int
    user_id: int | None
    name: str
    email: str
    phone: str
    internal_notes: str
    marketing_consent: bool
    consultation_profile: str
    total_visits: int
    is_repeat_client: bool
    loyalty_points: int
    last_visit_at: datetime | None = None


class CustomerNoteUpdate(BaseModel):
    internal_notes: str


class NotificationLogOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    customer_id: int
    appointment_id: int | None
    channel: str
    type: str
    status: str
    sent_at: datetime


class AdminKPIsOut(BaseModel):
    today_appointments: int
    total_customers: int
    upcoming_bookings: int
    monthly_revenue: Decimal
    cancellation_rate: float
    pending_approvals: int


class CategoryRevenueItem(BaseModel):
    category: str
    bookings: int
    revenue: Decimal


class AnalyticsReportOut(BaseModel):
    kpis: AdminKPIsOut
    revenue_by_category: list[CategoryRevenueItem]
    status_breakdown: dict[str, int]
