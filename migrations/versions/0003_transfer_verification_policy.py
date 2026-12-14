"""Persist whether a transfer requires email verification."""

from alembic import op
import sqlalchemy as sa
from sqlalchemy import inspect

revision = "0003_transfer_verification_policy"
down_revision = "0002_challenge_created_at"
branch_labels = None
depends_on = None


def upgrade() -> None:
    columns = {column["name"] for column in inspect(op.get_bind()).get_columns("transfers")}
    if "requires_verification" not in columns:
        op.add_column(
            "transfers",
            sa.Column("requires_verification", sa.Boolean(), server_default=sa.false(), nullable=False),
        )
    op.alter_column("transfers", "status", server_default="pending")


def downgrade() -> None:
    op.alter_column("transfers", "status", server_default="completed")
    op.drop_column("transfers", "requires_verification")
