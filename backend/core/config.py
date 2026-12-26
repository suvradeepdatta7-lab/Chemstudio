"""ChemStudio backend configuration loaded from environment variables."""

import os
import secrets
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

ENVIRONMENT = os.getenv("CHEMSTUDIO_ENV", "development").lower()
IS_PRODUCTION = ENVIRONMENT == "production"

# Database URL: PostgreSQL in production (e.g. postgresql+psycopg://...),
# local SQLite file by default for zero-setup development and testing.
DEFAULT_SQLITE = f"sqlite:///{(BASE_DIR / 'chemstudio.db').as_posix()}"
DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_SQLITE)

# Normalize legacy postgres:// URLs from some cloud providers.
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql+psycopg://", 1)

# JWT signing secret — MUST be set via CHEMSTUDIO_SECRET_KEY in production.
_env_secret = os.getenv("CHEMSTUDIO_SECRET_KEY", "").strip()
if _env_secret:
    SECRET_KEY = _env_secret
elif IS_PRODUCTION:
    raise RuntimeError(
        "CHEMSTUDIO_SECRET_KEY environment variable must be set in production."
    )
else:
    # Ephemeral per-process random secret for local development only.
    SECRET_KEY = secrets.token_urlsafe(48)

JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = int(os.getenv("CHEMSTUDIO_TOKEN_EXPIRE_HOURS", "24"))

# CORS origins (comma-separated).
_default_origins = "http://localhost:5173,http://127.0.0.1:5173"
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CHEMSTUDIO_CORS_ORIGINS", _default_origins).split(",")
    if origin.strip()
]

# Request guardrails.
MAX_REQUEST_BODY_BYTES = int(os.getenv("CHEMSTUDIO_MAX_BODY_BYTES", str(2 * 1024 * 1024)))
RATE_LIMIT_GENERAL_PER_MIN = int(os.getenv("CHEMSTUDIO_RATE_LIMIT_PER_MIN", "120"))
RATE_LIMIT_AUTH_PER_MIN = int(os.getenv("CHEMSTUDIO_AUTH_RATE_LIMIT_PER_MIN", "20"))
