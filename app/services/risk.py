"""Deterministic risk policy for deciding when email-link verification is required."""

from decimal import Decimal
from app.config import get_settings


class RiskTierPolicy:
    """Simple, explainable strategy. Larger transfers require fresh email proof."""

    def requires_email_verification(self, amount: Decimal, projected_daily_total: Decimal) -> bool:
        settings = get_settings()
        return (
            amount >= settings.transfer_email_verification_threshold
            or projected_daily_total >= settings.transfer_email_verification_threshold
        )