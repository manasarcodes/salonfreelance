import hashlib
import hmac
import json
from decimal import Decimal

import httpx
from fastapi import APIRouter, BackgroundTasks, Depends, Header, HTTPException, Request, Response, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user, get_optional_user
from app.models.salon import Appointment, AppointmentService, Customer, Payment, User
from app.schemas.salon import (
    BookingCreate,
    BookingOut,
    BookingReschedule,
    BookingStatusUpdate,
    PaymentOut,
    PaymentOrderOut,
    PaymentOrderRequest,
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
    """Verify Razorpay's checkout signature before marking a payment paid."""
    settings = get_settings()
    res = await db.execute(select(Payment).where(Payment.appointment_id == payload.appointment_id))
    payment = res.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found")

    if not settings.RAZORPAY_KEY_SECRET:
        raise HTTPException(status_code=503, detail="Razorpay is not configured on the server")
    if not payload.razorpay_order_id or not payload.razorpay_payment_id or not payload.razorpay_signature:
        raise HTTPException(status_code=400, detail="Razorpay verification fields are required")
    if payment.razorpay_order_id != payload.razorpay_order_id:
        raise HTTPException(status_code=400, detail="Razorpay order does not match this appointment")

    expected_sig = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected_sig, payload.razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature")

    payment.razorpay_payment_id = payload.razorpay_payment_id
    payment.status = "paid"
    await db.commit()
    await db.refresh(payment)
    return PaymentOut.model_validate(payment)


@router.post("/payments/order", response_model=PaymentOrderOut)
async def create_payment_order(
    payload: PaymentOrderRequest,
    db: AsyncSession = Depends(get_db),
):
    """Create the Razorpay order server-side; the secret never reaches the browser."""
    settings = get_settings()
    if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
        raise HTTPException(status_code=503, detail="Razorpay is not configured on the server")

    res = await db.execute(select(Payment).where(Payment.appointment_id == payload.appointment_id))
    payment = res.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found")
    if payment.status != "pending":
        raise HTTPException(status_code=409, detail="This payment is no longer pending")

    amount_paise = int((Decimal(payment.amount) * 100).quantize(Decimal("1")))
    appointment_res = await db.execute(select(Appointment).where(Appointment.id == payload.appointment_id))
    appointment = appointment_res.scalar_one_or_none()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(
                "https://api.razorpay.com/v1/orders",
                auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
                json={
                    "amount": amount_paise,
                    "currency": "INR",
                    "receipt": appointment.booking_ref,
                    "notes": {"appointment_id": str(appointment.id), "booking_ref": appointment.booking_ref},
                },
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="Unable to reach Razorpay") from exc
    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail="Razorpay rejected the order request")

    order = response.json()
    payment.razorpay_order_id = order["id"]
    payment.provider_reference = order["id"]
    await db.commit()
    return PaymentOrderOut(
        appointment_id=appointment.id,
        order_id=order["id"],
        amount=amount_paise,
        currency="INR",
        key_id=settings.RAZORPAY_KEY_ID,
    )


@router.post("/payments/webhook", response_model=PaymentOut)
async def payment_webhook(
    request: Request,
    x_webhook_signature: str | None = Header(default=None),
    db: AsyncSession = Depends(get_db),
):
    """Handle Razorpay webhook events after verifying the raw request signature."""
    settings = get_settings()
    secret = settings.RAZORPAY_WEBHOOK_SECRET
    signature = request.headers.get("X-Razorpay-Signature")
    raw_body = await request.body()
    if not signature and x_webhook_signature:
        try:
            legacy = PaymentWebhookPayload.model_validate(json.loads(raw_body))
        except (json.JSONDecodeError, ValueError) as exc:
            raise HTTPException(status_code=400, detail="Invalid legacy webhook payload") from exc
        legacy_expected = hmac.new(
            settings.PAYMENT_WEBHOOK_SECRET.encode("utf-8"),
            f"{legacy.provider_reference}:{legacy.status}".encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(legacy_expected, x_webhook_signature):
            raise HTTPException(status_code=401, detail="Invalid webhook signature")
        res = await db.execute(select(Payment).where(Payment.provider_reference == legacy.provider_reference))
        payment = res.scalar_one_or_none()
        if not payment:
            raise HTTPException(status_code=404, detail="Payment not found")
        if legacy.status == "paid" and legacy.amount < payment.amount:
            raise HTTPException(status_code=400, detail="Paid amount is less than required server total")
        payment.status = legacy.status
        await db.commit()
        await db.refresh(payment)
        return PaymentOut.model_validate(payment)
    if not secret or not signature:
        raise HTTPException(status_code=401, detail="Missing Razorpay webhook configuration or signature")
    expected = hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, signature):
        raise HTTPException(status_code=401, detail="Invalid Razorpay webhook signature")
    try:
        body = json.loads(raw_body)
        event = body.get("event", "")
        entity = body.get("payload", {}).get("payment", {}).get("entity", {})
        if not entity:
            entity = body.get("payload", {}).get("refund", {}).get("entity", {})
    except (json.JSONDecodeError, AttributeError) as exc:
        raise HTTPException(status_code=400, detail="Invalid Razorpay webhook payload") from exc

    order_id = entity.get("order_id")
    payment_id = entity.get("id")
    if not order_id and not payment_id:
        raise HTTPException(status_code=400, detail="Webhook is missing payment identifiers")
    res = await db.execute(
        select(Payment).where(or_(Payment.razorpay_order_id == order_id, Payment.razorpay_payment_id == payment_id))
    )
    payment = res.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    status_by_event = {"payment.captured": "paid", "payment.authorized": "paid", "payment.failed": "failed", "refund.processed": "refunded"}
    next_status = status_by_event.get(event)
    if not next_status:
        return PaymentOut.model_validate(payment)
    if next_status == "paid" and entity.get("amount") is not None and int(entity["amount"]) < int(Decimal(payment.amount) * 100):
        raise HTTPException(status_code=400, detail="Paid amount is less than the server total")
    payment.razorpay_order_id = order_id or payment.razorpay_order_id
    payment.razorpay_payment_id = payment_id or payment.razorpay_payment_id
    payment.status = next_status
    await db.commit()
    await db.refresh(payment)
    return PaymentOut.model_validate(payment)
