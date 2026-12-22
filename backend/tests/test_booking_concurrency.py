import asyncio
import hashlib
import hmac
from datetime import datetime, time, timedelta
from decimal import Decimal

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import get_settings
from app.core.database import Base, get_db
from app.core.security import hash_password
from app.main import app
from app.models.salon import (
    CancellationPolicy,
    Customer,
    LoyaltyPoint,
    SalonSetting,
    Service,
    Staff,
    StaffBreak,
    StaffHour,
    StaffService,
    User,
)
from app.services.availability import SALON_TZ, local_dt_to_utc


@pytest.fixture
async def test_client(tmp_path):
    db_file = tmp_path / "test_salon.db"
    test_engine = create_async_engine(
        f"sqlite+aiosqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestSession = async_sessionmaker(bind=test_engine, class_=AsyncSession, expire_on_commit=False)

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async def override_get_db():
        async with TestSession() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db

    # Seed deterministic test fixtures
    async with TestSession() as db:
        db.add(SalonSetting(require_manual_approval=False, slot_interval_minutes=30, loyalty_points_per_100=10))
        db.add(
            CancellationPolicy(
                min_hours_notice=12,
                fee_percentage=25,
                policy_text="12 hours notice required.",
            )
        )
        admin = User(
            name="Admin User",
            email="admin@test.salon",
            password_hash=hash_password("AdminPass!1"),
            role="admin",
        )
        cust_user = User(
            name="Test Client",
            email="client@test.salon",
            password_hash=hash_password("ClientPass!1"),
            role="customer",
        )
        db.add_all([admin, cust_user])
        await db.flush()

        db.add(Customer(user_id=cust_user.id, phone="+919999999999", guest_name=cust_user.name, guest_email=cust_user.email))

        svc_hair = Service(
            name="Signature Hair Styling",
            category="Hair",
            description="Cut and blowout",
            price=Decimal("799.00"),
            duration_minutes=60,
            active=True,
        )
        svc_skin = Service(
            name="Signature Facial",
            category="Skin",
            description="Botanical facial",
            price=Decimal("1499.00"),
            duration_minutes=75,
            active=True,
        )
        db.add_all([svc_hair, svc_skin])
        await db.flush()

        st1 = Staff(name="Ananya", specialty="Hair", active=True)
        st2 = Staff(name="Kabir", specialty="Hair & Makeup", active=True)
        db.add_all([st1, st2])
        await db.flush()

        db.add_all(
            [
                StaffService(staff_id=st1.id, service_id=svc_hair.id),
                StaffService(staff_id=st2.id, service_id=svc_hair.id),
                StaffService(staff_id=st1.id, service_id=svc_skin.id),
            ]
        )

        # Open Mon-Sat 10:00 - 18:00; Sunday (6) closed
        for st in (st1, st2):
            for wd in range(0, 6):
                db.add(StaffHour(staff_id=st.id, weekday=wd, start_time=time(10, 0), end_time=time(18, 0)))

        # Break for st1 next working day 13:00 - 14:00
        target_day = _next_open_day()
        db.add(
            StaffBreak(
                staff_id=st1.id,
                start_at=local_dt_to_utc(target_day, time(13, 0)),
                end_at=local_dt_to_utc(target_day, time(14, 0)),
                reason="Lunch",
            )
        )
        await db.commit()

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        yield client

    app.dependency_overrides.clear()
    await test_engine.dispose()


def _next_open_day():
    d = (datetime.now(SALON_TZ) + timedelta(days=2)).date()
    while d.weekday() == 6:  # skip Sunday
        d += timedelta(days=1)
    return d


def _next_sunday():
    d = (datetime.now(SALON_TZ) + timedelta(days=1)).date()
    while d.weekday() != 6:
        d += timedelta(days=1)
    return d


async def test_concurrent_bookings_never_double_book(test_client: AsyncClient):
    target_day = _next_open_day()
    slot_start = datetime.combine(target_day, time(11, 0), tzinfo=SALON_TZ).isoformat()

    async def attempt_book(idx: int):
        return await test_client.post(
            "/api/bookings",
            json={
                "service_ids": [1],
                "staff_id": 1,
                "start_at": slot_start,
                "customer_name": f"Guest {idx}",
                "customer_phone": f"+91980000000{idx}",
                "customer_email": f"guest{idx}@example.com",
            },
        )

    responses = await asyncio.gather(*(attempt_book(i) for i in range(5)))
    statuses = [r.status_code for r in responses]

    assert statuses.count(201) == 1, f"Expected exactly 1 successful booking, got {statuses}"
    assert statuses.count(409) == 4, f"Expected 4 conflict responses, got {statuses}"


async def test_overlapping_window_rejected_and_server_computes_price_and_end_at(test_client: AsyncClient):
    target_day = _next_open_day()
    slot_10 = datetime.combine(target_day, time(10, 0), tzinfo=SALON_TZ).isoformat()
    slot_10_30 = datetime.combine(target_day, time(10, 30), tzinfo=SALON_TZ).isoformat()

    # Book 75-min facial (service 2) + 60-min hair (service 1) = 135 mins, ₹2298.00
    res1 = await test_client.post(
        "/api/bookings",
        json={
            "service_ids": [1, 2],
            "staff_id": 1,
            "start_at": slot_10,
            "customer_name": "Priya",
            "customer_phone": "+919811112222",
            "customer_email": "priya@example.com",
        },
    )
    assert res1.status_code == 201
    data = res1.json()
    assert Decimal(data["total_price"]) == Decimal("2298.00")
    start_dt = datetime.fromisoformat(data["start_at"])
    end_dt = datetime.fromisoformat(data["end_at"])
    assert int((end_dt - start_dt).total_seconds() // 60) == 135

    # Overlapping attempt at 10:30 for staff 1 must fail with 409
    res_overlap = await test_client.post(
        "/api/bookings",
        json={
            "service_ids": [1],
            "staff_id": 1,
            "start_at": slot_10_30,
            "customer_name": "Overlap Guest",
            "customer_phone": "+919811113333",
            "customer_email": "overlap@example.com",
        },
    )
    assert res_overlap.status_code == 409


async def test_any_available_assigns_second_stylist_and_respects_breaks_and_closed_days(test_client: AsyncClient):
    target_day = _next_open_day()
    slot_11 = datetime.combine(target_day, time(11, 0), tzinfo=SALON_TZ).isoformat()

    # Two concurrent "Any Available" requests for service 1 (both st1 & st2 can perform it)
    r1, r2, r3 = await asyncio.gather(
        test_client.post(
            "/api/bookings",
            json={
                "service_ids": [1],
                "staff_id": None,
                "start_at": slot_11,
                "customer_name": "Client A",
                "customer_phone": "+919800010001",
                "customer_email": "a@example.com",
            },
        ),
        test_client.post(
            "/api/bookings",
            json={
                "service_ids": [1],
                "staff_id": None,
                "start_at": slot_11,
                "customer_name": "Client B",
                "customer_phone": "+919800010002",
                "customer_email": "b@example.com",
            },
        ),
        test_client.post(
            "/api/bookings",
            json={
                "service_ids": [1],
                "staff_id": None,
                "start_at": slot_11,
                "customer_name": "Client C",
                "customer_phone": "+919800010003",
                "customer_email": "c@example.com",
            },
        ),
    )
    codes = sorted([r1.status_code, r2.status_code, r3.status_code])
    assert codes == [201, 201, 409]
    assigned_staff = {r.json()["staff_id"] for r in (r1, r2, r3) if r.status_code == 201}
    assert assigned_staff == {1, 2}

    # Booking during staff 1's break (13:00-14:00) must fail
    break_slot = datetime.combine(target_day, time(13, 0), tzinfo=SALON_TZ).isoformat()
    r_break = await test_client.post(
        "/api/bookings",
        json={
            "service_ids": [1],
            "staff_id": 1,
            "start_at": break_slot,
            "customer_name": "Break Test",
            "customer_phone": "+919800010004",
            "customer_email": "break@example.com",
        },
    )
    assert r_break.status_code == 409

    # Booking on closed Sunday must fail and availability must be empty
    sunday = _next_sunday()
    avail = await test_client.get(f"/api/availability/slots?date={sunday.isoformat()}&service_ids=1&staff_id=1")
    assert avail.status_code == 200
    assert avail.json() == []


async def test_rbac_loyalty_and_webhook_verification(test_client: AsyncClient):
    cust_login = await test_client.post(
        "/api/auth/login",
        json={"email": "client@test.salon", "password": "ClientPass!1"},
    )
    assert cust_login.status_code == 200
    cust_token = cust_login.json()["access_token"]

    # Customer cannot hit admin KPIs
    forbidden = await test_client.get(
        "/api/admin/kpis",
        headers={"Authorization": f"Bearer {cust_token}"},
    )
    assert forbidden.status_code == 403

    # Create booking as customer
    target_day = _next_open_day()
    slot_15 = datetime.combine(target_day, time(15, 0), tzinfo=SALON_TZ).isoformat()
    booking_res = await test_client.post(
        "/api/bookings",
        headers={"Authorization": f"Bearer {cust_token}"},
        json={
            "service_ids": [2],
            "staff_id": 1,
            "start_at": slot_15,
            "customer_name": "Test Client",
            "customer_phone": "+919999999999",
            "customer_email": "client@test.salon",
        },
    )
    assert booking_res.status_code == 201
    booking = booking_res.json()
    provider_ref = booking["payment"]["provider_reference"]

    # Webhook without signature fails
    bad_wh = await test_client.post(
        "/api/payments/webhook",
        json={"provider_reference": provider_ref, "status": "paid", "amount": "1499.00"},
    )
    assert bad_wh.status_code == 401

    # Webhook with valid HMAC marks payment paid
    sig = hmac.new(
        get_settings().PAYMENT_WEBHOOK_SECRET.encode("utf-8"),
        f"{provider_ref}:paid".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    good_wh = await test_client.post(
        "/api/payments/webhook",
        headers={"X-Webhook-Signature": sig},
        json={"provider_reference": provider_ref, "status": "paid", "amount": "1499.00"},
    )
    assert good_wh.status_code == 200
    assert good_wh.json()["status"] == "paid"

    # Admin marks appointment completed -> awards loyalty points idempotently
    admin_login = await test_client.post(
        "/api/auth/login",
        json={"email": "admin@test.salon", "password": "AdminPass!1"},
    )
    admin_token = admin_login.json()["access_token"]
    comp_res = await test_client.patch(
        f"/api/bookings/{booking['id']}/status",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"status": "completed"},
    )
    assert comp_res.status_code == 200
    assert comp_res.json()["status"] == "completed"

    loyalty_res = await test_client.get(
        "/api/portal/loyalty",
        headers={"Authorization": f"Bearer {cust_token}"},
    )
    assert loyalty_res.status_code == 200
    assert loyalty_res.json()["total_points"] >= 140


async def test_phone_registration_and_phone_login(test_client: AsyncClient):
    reg_res = await test_client.post(
        "/api/auth/register",
        json={
            "name": "Tara Rao",
            "phone": "+91 98765 43210",
            "password": "MyCustomPassword!1",
            "marketing_consent": True,
        },
    )
    assert reg_res.status_code == 201
    assert reg_res.json()["user"]["name"] == "Tara Rao"

    # Login using 10-digit local phone format without +91 or spaces
    login_res = await test_client.post(
        "/api/auth/login",
        json={"phone": "9876543210", "password": "MyCustomPassword!1"},
    )
    assert login_res.status_code == 200
    assert login_res.json()["user"]["name"] == "Tara Rao"


async def test_razorpay_order_and_signature_verification(test_client: AsyncClient, monkeypatch):
    from app.api.routes import bookings as bookings_route

    settings = get_settings()
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_unit_key")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "unit_test_secret_12345")

    class FakeOrders:
        def create(self, data):
            assert data.get("payment_capture") == 1
            return {"id": "order_test_001", "amount": data["amount"], "currency": data["currency"]}

    class FakePayments:
        status_by_id = {"pay_test_999": "captured", "pay_test_fail": "failed"}

        def fetch(self, payment_id):
            st = self.status_by_id.get(payment_id, "captured")
            return {"id": payment_id, "status": st, "amount": 79900, "error_description": "Bank declined"}

        def capture(self, payment_id, amount):
            return {"id": payment_id, "status": "captured", "amount": amount}

    class FakeClient:
        orders = FakeOrders()
        payments = FakePayments()

        def __init__(self, auth=None):
            self.order = self.orders
            self.payment = self.payments

    monkeypatch.setattr(bookings_route.razorpay, "Client", FakeClient)

    # Amount < 100 paise must fail with 400
    too_small = await test_client.post(
        "/api/create-order",
        json={"amount": 50, "currency": "INR", "receipt": "rcpt_small"},
    )
    assert too_small.status_code == 400

    # Create booking and order for appointment
    target_day = _next_open_day()
    slot_16 = datetime.combine(target_day, time(16, 0), tzinfo=SALON_TZ).isoformat()
    booking_res = await test_client.post(
        "/api/bookings",
        json={
            "service_ids": [1],
            "staff_id": 1,
            "start_at": slot_16,
            "customer_name": "Rhea Kapoor",
            "customer_phone": "+919822223333",
            "customer_email": "rhea@example.com",
            "pay_now": True,
        },
    )
    assert booking_res.status_code == 201
    appt_id = booking_res.json()["id"]

    order_res = await test_client.post("/api/payments/order", json={"appointment_id": appt_id})
    assert order_res.status_code == 200
    order_data = order_res.json()
    assert order_data["order_id"] == "order_test_001"
    assert order_data["amount"] == 79900
    assert order_data["currency"] == "INR"
    assert order_data["key_id"] == "rzp_test_unit_key"

    # Mismatched signature must fail with 400
    bad_verify = await test_client.post(
        "/api/verify-payment",
        json={
            "appointment_id": appt_id,
            "razorpay_order_id": "order_test_001",
            "razorpay_payment_id": "pay_test_999",
            "razorpay_signature": "deadbeef",
        },
    )
    assert bad_verify.status_code == 400

    # Missing fields must fail with 400
    missing_verify = await test_client.post(
        "/api/verify-payment",
        json={"appointment_id": appt_id, "razorpay_order_id": "order_test_001"},
    )
    assert missing_verify.status_code == 400

    # Failed payment in Razorpay must fail with 400 even if signature matches
    fail_sig = hmac.new(
        b"unit_test_secret_12345",
        b"order_test_001|pay_test_fail",
        hashlib.sha256,
    ).hexdigest()
    failed_verify = await test_client.post(
        "/api/verify-payment",
        json={
            "appointment_id": appt_id,
            "razorpay_order_id": "order_test_001",
            "razorpay_payment_id": "pay_test_fail",
            "razorpay_signature": fail_sig,
        },
    )
    assert failed_verify.status_code == 400

    # Valid HMAC-SHA256 signature and captured Razorpay payment marks payment paid
    valid_sig = hmac.new(
        b"unit_test_secret_12345",
        b"order_test_001|pay_test_999",
        hashlib.sha256,
    ).hexdigest()
    good_verify = await test_client.post(
        "/api/verify-payment",
        json={
            "appointment_id": appt_id,
            "razorpay_order_id": "order_test_001",
            "razorpay_payment_id": "pay_test_999",
            "razorpay_signature": valid_sig,
        },
    )
    assert good_verify.status_code == 200
    assert good_verify.json()["status"] == "paid"
    assert good_verify.json()["razorpay_payment_id"] == "pay_test_999"

