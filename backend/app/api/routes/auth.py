from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import create_access_token, get_current_user, hash_password, verify_password
from app.models.salon import Customer, LoyaltyPoint, User
from app.schemas.salon import LoginRequest, RegisterRequest, TokenResponse, UserOut

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _normalize_phone_digits(raw: str) -> str:
    digits = "".join(ch for ch in raw if ch.isdigit())
    # Match last 10 digits when country code (+91, etc.) is included
    return digits[-10:] if len(digits) > 10 else digits


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register_customer(payload: RegisterRequest, db: AsyncSession = Depends(get_db)):
    clean_phone = payload.phone.strip()
    norm_phone = _normalize_phone_digits(clean_phone)

    if norm_phone:
        custs_res = await db.execute(select(Customer).where(Customer.user_id.is_not(None)))
        for c in custs_res.scalars().all():
            if _normalize_phone_digits(c.phone) == norm_phone:
                raise HTTPException(status_code=400, detail="An account with this phone number already exists")

    resolved_email = (
        payload.email.lower()
        if payload.email
        else f"client.{norm_phone}@phone.atelierbeauty.local"
    )
    existing = await db.execute(select(User).where(User.email == resolved_email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="An account with these details already exists")

    user = User(
        name=payload.name.strip(),
        email=resolved_email,
        password_hash=hash_password(payload.password),
        role="customer",
    )
    db.add(user)
    await db.flush()

    # Link any prior guest customer profile with matching phone digits so past/guest bookings appear in Client Portal
    customer: Customer | None = None
    if norm_phone:
        guest_res = await db.execute(select(Customer).where(Customer.user_id.is_(None)))
        for g in guest_res.scalars().all():
            if _normalize_phone_digits(g.phone) == norm_phone:
                customer = g
                customer.user_id = user.id
                customer.phone = clean_phone
                customer.marketing_consent = customer.marketing_consent or payload.marketing_consent
                if not customer.guest_name:
                    customer.guest_name = user.name
                break

    if customer is None:
        customer = Customer(
            user_id=user.id,
            phone=clean_phone,
            marketing_consent=payload.marketing_consent,
            guest_name=user.name,
            guest_email=user.email,
        )
        db.add(customer)
        await db.flush()

    # Welcome bonus points
    db.add(
        LoyaltyPoint(
            customer_id=customer.id,
            points=50,
            transaction_type="earned",
            reference_id="welcome_bonus",
        )
    )
    await db.commit()
    await db.refresh(user)

    token = create_access_token(subject=str(user.id), role=user.role)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    user: User | None = None

    if payload.email:
        res = await db.execute(select(User).where(User.email == payload.email.lower()))
        user = res.scalar_one_or_none()
    elif payload.phone:
        target_digits = _normalize_phone_digits(payload.phone)
        if not target_digits:
            raise HTTPException(status_code=401, detail="Invalid phone number or password")
        custs_res = await db.execute(
            select(Customer).options(selectinload(Customer.user)).where(Customer.user_id.is_not(None))
        )
        for cust in custs_res.scalars().all():
            if _normalize_phone_digits(cust.phone) == target_digits and cust.user:
                user = cust.user
                break

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid phone/email or password",
        )

    token = create_access_token(subject=str(user.id), role=user.role)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.get("/me", response_model=UserOut)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)
