"""Merge video gallery and Razorpay migration heads.

Revision ID: 0003_merge_video_gallery_and_razorpay
Revises: 0002_video_gallery, 0002_razorpay_payment_fields
"""
from typing import Sequence, Union


revision: str = "0003_merge_video_gallery_and_razorpay"
down_revision: Union[str, Sequence[str], None] = (
    "0002_video_gallery",
    "0002_razorpay_payment_fields",
)
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
