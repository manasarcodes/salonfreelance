"""Add managed video gallery.

Revision ID: 0002_video_gallery
Revises: 0001_initial_schema
Create Date: 2026-12-14
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_video_gallery"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "video_gallery_items",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("title", sa.String(180), nullable=False),
        sa.Column("description", sa.Text(), nullable=False, server_default=""),
        sa.Column("category", sa.String(60), nullable=False),
        sa.Column("source_type", sa.String(20), nullable=False),
        sa.Column("video_url", sa.String(1000), nullable=False, server_default=""),
        sa.Column("thumbnail_url", sa.String(1000), nullable=False, server_default=""),
        sa.Column("status", sa.String(12), nullable=False, server_default="draft"),
        sa.Column("featured", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("duration_seconds", sa.Integer(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "source_type IN ('upload', 'youtube', 'instagram')",
            name="ck_video_gallery_source_type",
        ),
        sa.CheckConstraint("status IN ('published', 'draft')", name="ck_video_gallery_status"),
    )
    op.create_index("ix_video_gallery_items_id", "video_gallery_items", ["id"])
    op.create_index("ix_video_gallery_items_category", "video_gallery_items", ["category"])
    op.create_index("ix_video_gallery_items_status", "video_gallery_items", ["status"])


def downgrade() -> None:
    op.drop_index("ix_video_gallery_items_status", table_name="video_gallery_items")
    op.drop_index("ix_video_gallery_items_category", table_name="video_gallery_items")
    op.drop_index("ix_video_gallery_items_id", table_name="video_gallery_items")
    op.drop_table("video_gallery_items")
