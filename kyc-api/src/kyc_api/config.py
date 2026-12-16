"""Runtime configuration. Secrets come from the environment, never from source code."""

from __future__ import annotations

import json
import os
from dataclasses import dataclass, field
from decimal import Decimal
from pathlib import Path

PACKAGE_DIR = Path(__file__).resolve().parent
DEFAULT_CONTRACT_PATH = PACKAGE_DIR.parent.parent / "contract" / "openapi.yaml"


class ConfigError(RuntimeError):
    """Raised when required configuration is missing or invalid."""


@dataclass(frozen=True)
class RiskPolicy:
    """AML risk policy. All thresholds and weights are exact decimals."""

    medium_threshold: Decimal = Decimal("30")
    high_threshold: Decimal = Decimal("60")
    sanctions_match_weight: Decimal = Decimal("100")
    possible_sanctions_match_weight: Decimal = Decimal("40")
    pep_weight: Decimal = Decimal("35")
    high_risk_country_weight: Decimal = Decimal("25")
    high_volume_weight: Decimal = Decimal("15")
    high_volume_threshold: Decimal = Decimal("10000.00")
    suspicious_document_weight: Decimal = Decimal("30")
    mismatched_document_weight: Decimal = Decimal("20")
    high_risk_countries: frozenset[str] = frozenset({"IR", "KP", "MM", "SY"})


@dataclass(frozen=True)
class Settings:
    jwt_secret: str
    jwt_algorithm: str = "HS256"
    jwt_issuer: str = "kyc-api"
    jwt_audience: str = "kyc-api"
    token_ttl_seconds: int = 900
    users_file: Path | None = None
    contract_path: Path = DEFAULT_CONTRACT_PATH
    max_upload_bytes: int = 10 * 1024 * 1024
    min_onboarding_age: int = 18
    utility_bill_max_age_days: int = 90
    sanctions_match_threshold: Decimal = Decimal("0.92")
    sanctions_review_threshold: Decimal = Decimal("0.80")
    screening_list_max_age_days: int = 30
    ocr_min_confidence: Decimal = Decimal("0.80")
    audit_retention_years: int = 5
    risk: RiskPolicy = field(default_factory=RiskPolicy)

    @classmethod
    def from_env(cls) -> Settings:
        secret = os.environ.get("KYC_JWT_SECRET", "")
        if len(secret) < 32:
            raise ConfigError("KYC_JWT_SECRET must be set to at least 32 characters")
        users_file = os.environ.get("KYC_USERS_FILE")
        kwargs: dict[str, object] = {"jwt_secret": secret}
        if users_file:
            kwargs["users_file"] = Path(users_file)
        if ttl := os.environ.get("KYC_TOKEN_TTL_SECONDS"):
            kwargs["token_ttl_seconds"] = int(ttl)
        if contract := os.environ.get("KYC_CONTRACT_PATH"):
            kwargs["contract_path"] = Path(contract)
        return cls(**kwargs)  # type: ignore[arg-type]


def load_users_file(path: Path) -> list[dict[str, str]]:
    """Load staff users: a JSON list of {username, role, password_hash}."""
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, list):
        raise ConfigError("users file must contain a JSON list")
    return data
