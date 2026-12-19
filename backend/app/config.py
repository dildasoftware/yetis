from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    """Tüm ayarlar ortam değişkeninden gelir; örnek değerler `.env.example` içindedir."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    DEMO_MODE: bool = True
    AI_PROVIDER: str = ""
    AI_API_KEY: SecretStr = SecretStr("")
    MODEL_GENERATE: str = ""
    MODEL_CHECK: str = ""
    AI_TIMEOUT_S: int = 20
    RECORD_FIXTURES: bool = False

    GUIDANCE_THRESHOLD_DAYS: int = 5
    LADDER_NOT_STARTED_DAYS: int = 2
    RETURN_PLAN_PACKAGES: int = 5

    MAX_SUMMARY_WORDS: int = 180
    MAX_AVG_SENTENCE_WORDS: int = 14
    MAX_SENTENCE_WORDS: int = 25
    VERY_SIMPLE_MAX_SUMMARY_WORDS: int = 120
    VERY_SIMPLE_MAX_AVG_SENTENCE_WORDS: int = 10
    VERY_SIMPLE_MAX_SENTENCE_WORDS: int = 20

    FEATURE_JOURNEY: bool = False
    FEATURE_TTS: bool = False
    FEATURE_CONTENT_LINKS: bool = False
    FEATURE_LADDER: bool = False
    FEATURE_PARENT_ABSENCE_COUNT: bool = False
    FEATURE_MANUAL_ATTENDANCE: bool = False
    FEATURE_WARMUP: bool = False
    FEATURE_RETURN_PLAN: bool = False
    FEATURE_OFFLINE: bool = False

    AUTH_PROVIDER: Literal["demo"] = "demo"
    DEMO_TEACHER_PIN: SecretStr = SecretStr("")
    SMS_PROVIDER: Literal["mock", "http"] = "mock"
    SMS_API_KEY: SecretStr = SecretStr("")
    SMS_SENDER_ID: SecretStr = SecretStr("")
    SMS_RECIPIENTS: SecretStr = SecretStr("")
    SMS_RATE_PER_MIN: int = Field(default=5, ge=1, le=100)

    LIVE_PIN: SecretStr = SecretStr("")
    LIVE_RATE_PER_MIN: int = 10

    DB_PATH: Path = BACKEND_DIR / "yetis.sqlite3"
    CORS_ORIGINS: list[str] = ["http://localhost:5173"]

    @property
    def mode(self) -> str:
        return "DEMO" if self.DEMO_MODE else "LIVE"

    @property
    def ai_ready(self) -> bool:
        """Canlı modda sağlayıcı ve anahtar tanımlı mı; demo modunda canlı çağrı yoktur."""
        if self.DEMO_MODE:
            return False
        return bool(self.AI_PROVIDER and self.AI_API_KEY.get_secret_value())

    def features(self) -> dict[str, bool]:
        """`FEATURE_*` bayraklarını öneksiz, küçük harfli adlarla verir (arayüz menüsü için)."""
        prefix = "FEATURE_"
        return {
            name.removeprefix(prefix).lower(): getattr(self, name)
            for name in type(self).model_fields
            if name.startswith(prefix)
        }


@lru_cache
def get_settings() -> Settings:
    return Settings()
