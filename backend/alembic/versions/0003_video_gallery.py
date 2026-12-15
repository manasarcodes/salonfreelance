"""Add managed public and admin video gallery."""

from alembic import op
import sqlalchemy as sa

revision = "0003_video_gallery"
down_revision = "0002_razorpay_payment_fields"
branch_labels = None
depends_on = None


def upgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    if not inspector.has_table("video_gallery_items"):
        op.create_table(
            "video_gallery_items",
            sa.Column("id", sa.Integer(), primary_key=True),
            sa.Column("title", sa.String(length=160), nullable=False),
            sa.Column("description", sa.Text(), nullable=False, server_default=""),
            sa.Column("category", sa.String(length=60), nullable=False),
            sa.Column("source_type", sa.String(length=20), nullable=False),
            sa.Column("video_url", sa.String(length=1000), nullable=False),
            sa.Column("thumbnail_url", sa.String(length=1000), nullable=False, server_default=""),
            sa.Column("duration_seconds", sa.Integer(), nullable=True),
            sa.Column("status", sa.String(length=12), nullable=False, server_default="draft"),
            sa.Column("published", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("featured", sa.Boolean(), nullable=False, server_default=sa.false()),
            sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )
    else:
        columns = {column["name"] for column in inspector.get_columns("video_gallery_items")}
        if "status" not in columns:
            op.add_column(
                "video_gallery_items",
                sa.Column("status", sa.String(length=12), nullable=False, server_default="draft"),
            )
        if "published" not in columns:
            op.add_column(
                "video_gallery_items",
                sa.Column("published", sa.Boolean(), nullable=False, server_default=sa.false()),
            )
            if "status" in columns:
                op.execute(
                    "UPDATE video_gallery_items SET published = "
                    "CASE WHEN status = 'published' THEN TRUE ELSE FALSE END"
                )

    indexes = {index["name"] for index in sa.inspect(op.get_bind()).get_indexes("video_gallery_items")}
    for name, column in (
        ("ix_video_gallery_items_category", "category"),
        ("ix_video_gallery_items_published", "published"),
        ("ix_video_gallery_items_display_order", "display_order"),
    ):
        if name not in indexes:
            op.create_index(name, "video_gallery_items", [column])


def downgrade() -> None:
    inspector = sa.inspect(op.get_bind())
    if not inspector.has_table("video_gallery_items"):
        return
    columns = {column["name"] for column in inspector.get_columns("video_gallery_items")}
    indexes = {index["name"] for index in inspector.get_indexes("video_gallery_items")}
    for name in (
        "ix_video_gallery_items_display_order",
        "ix_video_gallery_items_published",
        "ix_video_gallery_items_category",
    ):
        if name in indexes:
            op.drop_index(name, table_name="video_gallery_items")
    if "status" in columns:
        if "published" in columns:
            op.drop_column("video_gallery_items", "published")
    else:
        op.drop_table("video_gallery_items")
