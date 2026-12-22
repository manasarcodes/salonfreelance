from functools import lru_cache
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import field_validator

BACKEND_ENV_FILE = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", str(BACKEND_ENV_FILE)),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "BEAUTY · SKIN · HAIR · YOU"
    APP_ENV: str = "development"
    SECRET_KEY: str = "dev-white-label-salon-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    DATABASE_URL: str = "sqlite+aiosqlite:///./salon_dev.db"
    PAYMENT_WEBHOOK_SECRET: str = "whsec_white_label_salon_demo_secret"
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""
    CORS_ORIGINS: str = "http://localhost:5178,http://127.0.0.1:5178,http://localhost:5173,http://127.0.0.1:5173,http://localhost:8081,http://127.0.0.1:8081"

    @field_validator("RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET", mode="before")
    @classmethod
    def strip_secret_whitespace(cls, value: str) -> str:
        return value.strip() if isinstance(value, str) else value

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_postgres_url(cls, value: str) -> str:
        # Hosted database providers commonly supply postgres:// or postgresql:// URLs
        # with libpq query params (sslmode, channel_binding) that asyncpg does not accept.
        if not isinstance(value, str):
            return value
        if value.startswith("postgres://"):
            value = value.replace("postgres://", "postgresql+asyncpg://", 1)
        elif value.startswith("postgresql://"):
            value = value.replace("postgresql://", "postgresql+asyncpg://", 1)

        if value.startswith("postgresql+asyncpg://"):
            parts = urlsplit(value)
            query = dict(parse_qsl(parts.query, keep_blank_values=True))
            sslmode = query.pop("sslmode", None)
            query.pop("channel_binding", None)
            if sslmode and sslmode != "disable" and "ssl" not in query:
                query["ssl"] = "verify-full" if sslmode == "verify-full" else "require"
            value = urlunsplit((parts.scheme, parts.netloc, parts.path, urlencode(query), parts.fragment))
        return value

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.CORS_ORIGINS.split(",") if origin.strip()]

    @property
    def is_postgres(self) -> bool:
        return self.DATABASE_URL.startswith("postgresql")


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    if settings.APP_ENV.lower() == "production":
        if settings.SECRET_KEY == "dev-white-label-salon-secret-key-change-in-production":
            raise RuntimeError("Set a unique SECRET_KEY before running in production.")
        if not settings.is_postgres:
            raise RuntimeError("Production deployments must use a persistent PostgreSQL DATABASE_URL.")
    return settings
