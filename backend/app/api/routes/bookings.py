import hashlib
import hmac
import json
from decimal import Decimal

import anyio
import razorpay
import razorpay.errors
import requests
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
    CreateOrderRequest,
    PaymentOut,
    PaymentOrderOut,
    PaymentOrderRequest,
    PaymentVerifyRequest,
    PaymentWebhookPayload,
    StandalonePaymentVerifyOut,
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


def _get_razorpay_client(key_id: str, key_secret: str) -> razorpay.Client:
    """Build a configured Razorpay SDK client or fail with 401 when credentials are missing."""
    if not key_id or not key_secret:
        raise HTTPException(status_code=401, detail="Razorpay credentials are not configured on the server")
    return razorpay.Client(auth=(key_id, key_secret))


async def _create_razorpay_order(
    amount_paise: int,
    currency: str,
    receipt: str,
    notes: dict[str, str] | None = None,
) -> tuple[dict, str]:
    """Create a Razorpay order via the official SDK, validating amount >= 100 paise."""
    if amount_paise < 100:
        raise HTTPException(status_code=400, detail="Minimum order amount is 100 paise (INR 1.00)")

    settings = get_settings()
    client = _get_razorpay_client(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
    order_payload: dict = {
        "amount": amount_paise,
        "currency": (currency or "INR").upper(),
        "receipt": receipt[:40] if receipt else "lumiere_receipt",
        "payment_capture": 1,
    }
    if notes:
        order_payload["notes"] = notes

    try:
        order = await anyio.to_thread.run_sync(client.order.create, order_payload)
    except razorpay.errors.BadRequestError as exc:
        msg = str(exc) or "Razorpay rejected the order request"
        if "authentication" in msg.lower() or "unauthorized" in msg.lower() or "key" in msg.lower():
            raise HTTPException(status_code=401, detail="Razorpay authentication failed") from exc
        raise HTTPException(status_code=400, detail=msg) from exc
    except (razorpay.errors.ServerError, razorpay.errors.GatewayError, requests.RequestException) as exc:
        raise HTTPException(status_code=500, detail="Razorpay API error while creating order") from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail="Unexpected error creating Razorpay order") from exc

    return order, settings.RAZORPAY_KEY_ID


async def _verify_razorpay_signature_and_persist(
    payload: PaymentVerifyRequest,
    db: AsyncSession,
) -> PaymentOut | StandalonePaymentVerifyOut:
    """Verify HMAC-SHA256(order_id|payment_id, KEY_SECRET) before marking payment paid."""
    settings = get_settings()
    if not settings.RAZORPAY_KEY_SECRET:
        raise HTTPException(status_code=401, detail="Razorpay secret is not configured on the server")
    if not payload.razorpay_order_id or not payload.razorpay_payment_id or not payload.razorpay_signature:
        raise HTTPException(status_code=400, detail="Razorpay verification fields are required")

    payment: Payment | None = None
    if payload.appointment_id is not None:
        res = await db.execute(select(Payment).where(Payment.appointment_id == payload.appointment_id))
        payment = res.scalar_one_or_none()
        if not payment:
            raise HTTPException(status_code=404, detail="Payment record not found")
        if payment.razorpay_order_id != payload.razorpay_order_id:
            raise HTTPException(status_code=400, detail="Razorpay order does not match this appointment")
    else:
        res = await db.execute(select(Payment).where(Payment.razorpay_order_id == payload.razorpay_order_id))
        payment = res.scalar_one_or_none()

    expected_sig = hmac.new(
        settings.RAZORPAY_KEY_SECRET.encode("utf-8"),
        f"{payload.razorpay_order_id}|{payload.razorpay_payment_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    if not hmac.compare_digest(expected_sig, payload.razorpay_signature):
        raise HTTPException(status_code=400, detail="Invalid Razorpay payment signature")

    if settings.RAZORPAY_KEY_ID:
        client = _get_razorpay_client(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
        try:
            rzp_payment = await anyio.to_thread.run_sync(client.payment.fetch, payload.razorpay_payment_id)
            rzp_status = str(rzp_payment.get("status") or "").lower()
            if rzp_status == "failed":
                detail = rzp_payment.get("error_description") or "Razorpay reported this transaction failed"
                raise HTTPException(status_code=400, detail=detail)
            if rzp_status == "authorized":
                capture_amount = int(rzp_payment.get("amount") or (int(Decimal(payment.amount) * 100) if payment else 0))
                if capture_amount >= 100:
                    captured = await anyio.to_thread.run_sync(
                        client.payment.capture, payload.razorpay_payment_id, capture_amount
                    )
                    rzp_status = str(captured.get("status") or rzp_status).lower()
            if rzp_status and rzp_status != "captured":
                raise HTTPException(
                    status_code=400,
                    detail=f"Payment is not captured in Razorpay (status: {rzp_status})",
                )
        except HTTPException:
            raise
        except razorpay.errors.BadRequestError as exc:
            raise HTTPException(status_code=400, detail=str(exc) or "Unable to verify Razorpay payment") from exc
        except (razorpay.errors.ServerError, razorpay.errors.GatewayError, requests.RequestException) as exc:
            raise HTTPException(status_code=500, detail="Razorpay API error while verifying payment") from exc

    if payment:
        payment.razorpay_payment_id = payload.razorpay_payment_id
        payment.status = "paid"
        await db.commit()
        await db.refresh(payment)
        return PaymentOut.model_validate(payment)

    return StandalonePaymentVerifyOut(
        verified=True,
        status="paid",
        razorpay_order_id=payload.razorpay_order_id,
        razorpay_payment_id=payload.razorpay_payment_id,
    )


async def _create_order_for_appointment(appointment_id: int, db: AsyncSession) -> PaymentOrderOut:
    """Create and persist a Razorpay order for an existing pending appointment payment."""
    res = await db.execute(select(Payment).where(Payment.appointment_id == appointment_id))
    payment = res.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment record not found")
    if payment.status != "pending":
        raise HTTPException(status_code=409, detail="This payment is no longer pending")

    appointment_res = await db.execute(select(Appointment).where(Appointment.id == appointment_id))
    appointment = appointment_res.scalar_one_or_none()
    if not appointment:
        raise HTTPException(status_code=404, detail="Appointment not found")

    amount_paise = int((Decimal(payment.amount) * 100).quantize(Decimal("1")))
    order, key_id = await _create_razorpay_order(
        amount_paise=amount_paise,
        currency="INR",
        receipt=appointment.booking_ref,
        notes={"appointment_id": str(appointment.id), "booking_ref": appointment.booking_ref},
    )
    payment.razorpay_order_id = order["id"]
    payment.provider_reference = order["id"]
    await db.commit()
    return PaymentOrderOut(
        appointment_id=appointment.id,
        order_id=order["id"],
        amount=amount_paise,
        currency="INR",
        key_id=key_id,
    )


@router.post("/payments/verify", response_model=PaymentOut | StandalonePaymentVerifyOut)
async def verify_payment(
    payload: PaymentVerifyRequest,
    db: AsyncSession = Depends(get_db),
):
    """Verify Razorpay's checkout signature before marking a payment paid."""
    return await _verify_razorpay_signature_and_persist(payload, db)


@router.post("/verify-payment", response_model=PaymentOut | StandalonePaymentVerifyOut)
async def verify_payment_standard(
    payload: PaymentVerifyRequest,
    db: AsyncSession = Depends(get_db),
):
    """Standard Razorpay verification alias sharing server signature verification."""
    return await _verify_razorpay_signature_and_persist(payload, db)


@router.post("/payments/order", response_model=PaymentOrderOut)
async def create_payment_order(
    payload: PaymentOrderRequest,
    db: AsyncSession = Depends(get_db),
):
    """Create the Razorpay order server-side; the secret never reaches the browser."""
    return await _create_order_for_appointment(payload.appointment_id, db)


@router.post("/create-order", response_model=PaymentOrderOut)
async def create_order_standard(
    payload: CreateOrderRequest,
    db: AsyncSession = Depends(get_db),
):
    """Standard Razorpay order endpoint for appointments or standalone INR/currency orders."""
    if payload.appointment_id is not None:
        return await _create_order_for_appointment(payload.appointment_id, db)
    if payload.amount is None:
        raise HTTPException(status_code=400, detail="Either appointment_id or amount (in paise) is required")
    order, key_id = await _create_razorpay_order(
        amount_paise=payload.amount,
        currency=payload.currency,
        receipt=payload.receipt,
    )
    return PaymentOrderOut(
        appointment_id=None,
        order_id=order["id"],
        amount=int(order.get("amount", payload.amount)),
        currency=str(order.get("currency", payload.currency)),
        key_id=key_id,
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
