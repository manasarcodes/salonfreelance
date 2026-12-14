"""Store Razorpay order and payment identifiers.

Revision ID: 0002_razorpay_payment_fields
Revises: 0001_initial_schema
"""
from alembic import op
import sqlalchemy as sa

revision = "0002_razorpay_payment_fields"
down_revision = "0001_initial_schema"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("payments", sa.Column("razorpay_order_id", sa.String(length=120), nullable=True))
    op.add_column("payments", sa.Column("razorpay_payment_id", sa.String(length=120), nullable=True))
    op.create_index("ix_payments_razorpay_order_id", "payments", ["razorpay_order_id"], unique=False)
    op.create_index("ix_payments_razorpay_payment_id", "payments", ["razorpay_payment_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_payments_razorpay_payment_id", table_name="payments")
    op.drop_index("ix_payments_razorpay_order_id", table_name="payments")
    op.drop_column("payments", "razorpay_payment_id")
    op.drop_column("payments", "razorpay_order_id")
