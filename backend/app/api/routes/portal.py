import secrets
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.salon import Appointment, Customer, GiftCard, LoyaltyPoint, Review, User
from app.schemas.salon import (
    GiftCardBalanceOut,
    GiftCardOut,
    GiftCardPurchaseRequest,
    LoyaltyEntryOut,
    LoyaltyRedeemRequest,
    LoyaltySummaryOut,
    ReviewCreate,
    ReviewOut,
)
from app.services.availability import ensure_utc

router = APIRouter(prefix="/api/portal", tags=["Customer Portal"])


def _compute_tier(points: int) -> tuple[str, str | None, int]:
    if points >= 1000:
        return "Atelier Privé", None, 0
    if points >= 400:
        return "Champagne Gold", "Atelier Privé", 1000 - points
    return "Alabaster Silver", "Champagne Gold", 400 - points


async def _get_customer_for_user(db: AsyncSession, user: User) -> Customer:
    res = await db.execute(select(Customer).where(Customer.user_id == user.id))
    customer = res.scalar_one_or_none()
    if not customer:
        customer = Customer(user_id=user.id, guest_name=user.name, guest_email=user.email)
        db.add(customer)
        await db.flush()
    return customer


@router.get("/loyalty", response_model=LoyaltySummaryOut)
async def get_loyalty_summary(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = await _get_customer_for_user(db, current_user)
    res = await db.execute(
        select(LoyaltyPoint)
        .where(LoyaltyPoint.customer_id == customer.id)
        .order_by(LoyaltyPoint.created_at.desc())
    )
    entries = list(res.scalars().all())
    total_points = sum(e.points for e in entries)
    tier, next_tier, pts_needed = _compute_tier(max(0, total_points))
    return LoyaltySummaryOut(
        total_points=max(0, total_points),
        tier=tier,
        next_tier=next_tier,
        points_to_next_tier=pts_needed,
        entries=[LoyaltyEntryOut.model_validate(e) for e in entries],
    )


@router.post("/loyalty/redeem", response_model=LoyaltySummaryOut)
async def redeem_loyalty_points(
    payload: LoyaltyRedeemRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = await _get_customer_for_user(db, current_user)
    res = await db.execute(select(LoyaltyPoint).where(LoyaltyPoint.customer_id == customer.id))
    current_balance = sum(e.points for e in res.scalars().all())
    if current_balance < payload.points:
        raise HTTPException(status_code=400, detail="Insufficient loyalty points for this reward")

    db.add(
        LoyaltyPoint(
            customer_id=customer.id,
            points=-abs(payload.points),
            transaction_type="redeemed",
            reference_id=payload.reward_name,
        )
    )
    await db.commit()
    return await get_loyalty_summary(db=db, current_user=current_user)


@router.get("/gift-cards", response_model=list[GiftCardOut])
async def list_my_gift_cards(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    res = await db.execute(
        select(GiftCard)
        .where(or_(GiftCard.purchaser_id == current_user.id, GiftCard.recipient_email == current_user.email))
        .order_by(GiftCard.created_at.desc())
    )
    return [GiftCardOut.model_validate(gc) for gc in res.scalars().all()]


@router.post("/gift-cards", response_model=GiftCardOut, status_code=status.HTTP_201_CREATED)
async def purchase_gift_card(
    payload: GiftCardPurchaseRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    code = f"GFT-{secrets.token_hex(2).upper()}-{secrets.token_hex(2).upper()}"
    gc = GiftCard(
        code=code,
        purchaser_id=current_user.id,
        recipient_email=payload.recipient_email.lower(),
        initial_balance=payload.amount,
        remaining_balance=payload.amount,
        expires_at=datetime.now(timezone.utc) + timedelta(days=365),
        active=True,
    )
    db.add(gc)
    await db.commit()
    await db.refresh(gc)
    return GiftCardOut.model_validate(gc)


@router.get("/gift-cards/check/{code}", response_model=GiftCardBalanceOut)
async def check_gift_card_balance(code: str, db: AsyncSession = Depends(get_db)):
    res = await db.execute(select(GiftCard).where(GiftCard.code == code.strip().upper()))
    gc = res.scalar_one_or_none()
    if not gc:
        raise HTTPException(status_code=404, detail="Gift card code not found")
    return GiftCardBalanceOut(
        code=gc.code,
        remaining_balance=gc.remaining_balance,
        initial_balance=gc.initial_balance,
        expires_at=ensure_utc(gc.expires_at),
        active=gc.active,
    )


@router.post("/reviews", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
async def submit_review(
    payload: ReviewCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    customer = await _get_customer_for_user(db, current_user)
    if payload.appointment_id is not None:
        appt_res = await db.execute(select(Appointment).where(Appointment.id == payload.appointment_id))
        appt = appt_res.scalar_one_or_none()
        if not appt or appt.customer_id != customer.id:
            raise HTTPException(status_code=403, detail="Invalid appointment for review")

    review = Review(
        customer_id=customer.id,
        appointment_id=payload.appointment_id,
        rating=payload.rating,
        comment=payload.comment.strip(),
        approved=False,  # Requires admin moderation
        consent_gallery=payload.consent_gallery,
        before_image_url=payload.before_image_url,
        after_image_url=payload.after_image_url,
    )
    db.add(review)
    await db.commit()
    await db.refresh(review)

    return ReviewOut(
        id=review.id,
        customer_id=review.customer_id,
        customer_name=current_user.name,
        appointment_id=review.appointment_id,
        rating=review.rating,
        comment=review.comment,
        approved=review.approved,
        consent_gallery=review.consent_gallery,
        before_image_url=review.before_image_url,
        after_image_url=review.after_image_url,
        created_at=ensure_utc(review.created_at),
    )
