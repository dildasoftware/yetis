import logging
import secrets
import time
from collections import deque
from pathlib import Path
from typing import Annotated, TypeVar

from fastapi import Header
from pydantic import BaseModel, ValidationError

from app.ai import AIProvider, DemoAIProvider, LiveAIProvider, cache_key, render_prompt
from app.ai.errors import AIUnavailableError
from app.ai.provider import FIXTURES_DIR
from app.config import get_settings
from app.db import get_conn

T = TypeVar("T", bound=BaseModel)

logger = logging.getLogger("yetis.security")

RATE_WINDOW_SECONDS = 60.0


class InMemoryRateLimiter:
    """Dakika başına canlı yapay zekâ çağrılarını kayan pencerede sınırlar."""

    def __init__(self, window_seconds: float = RATE_WINDOW_SECONDS) -> None:
        self._window_seconds = window_seconds
        self._timestamps: deque[float] = deque()

    def check_and_consume(self, limit: int, *, now: float | None = None) -> None:
        if limit <= 0:
            raise AIUnavailableError(
                "Canlı yapay zekâ çağrı sınırı kapalı.",
                details={"reason": "rate_limit", "limit_per_min": limit},
            )
        current = time.monotonic() if now is None else now
        cutoff = current - self._window_seconds
        while self._timestamps and self._timestamps[0] <= cutoff:
            self._timestamps.popleft()
        if len(self._timestamps) >= limit:
            logger.info("live_rate_limit_exceeded limit=%d", limit)
            raise AIUnavailableError(
                "Dakika başına canlı yapay zekâ çağrı sınırı aşıldı.",
                details={"reason": "rate_limit", "limit_per_min": limit},
            )
        self._timestamps.append(current)

    def reset(self) -> None:
        self._timestamps.clear()


_rate_limiter = InMemoryRateLimiter()


def reset_rate_limiter() -> None:
    _rate_limiter.reset()


def _read_ai_cache(key: str) -> str | None:
    conn = get_conn()
    try:
        row = conn.execute("SELECT response FROM ai_cache WHERE key = ?", (key,)).fetchone()
        return str(row["response"]) if row is not None else None
    finally:
        conn.close()


class CacheOrDemoOnlyProvider:
    """PIN olmadığında yalnız SQLite önbelleğini ve demo kayıtlarını okur; canlıya gitmez."""

    def __init__(self, fixtures_dir: Path = FIXTURES_DIR) -> None:
        self._fixtures_dir = fixtures_dir

    async def complete_json(
        self,
        task: str,
        prompt_name: str,
        variables: dict[str, str],
        schema: type[T],
    ) -> T:
        prompt = render_prompt(prompt_name, variables)
        key = cache_key(task, prompt)
        cached = _read_ai_cache(key)
        if cached is not None:
            try:
                return schema.model_validate_json(cached)
            except ValidationError:
                pass

        demo = DemoAIProvider(fixtures_dir=self._fixtures_dir)
        try:
            return await demo.complete_json(task, prompt_name, variables, schema)
        except AIUnavailableError as exc:
            raise AIUnavailableError("Canlı yapay zekâ çağrısı için geçerli PIN gerekir.") from exc


def require_live_pin(
    x_live_pin: Annotated[str | None, Header(alias="X-Live-Pin")] = None,
) -> bool:
    """`LIVE_PIN` tanımlıysa `X-Live-Pin` başlığını doğrular; PIN asla loglanmaz."""
    settings = get_settings()
    if settings.DEMO_MODE:
        return False

    return validate_live_pin(x_live_pin)


def validate_live_pin(x_live_pin: str | None) -> bool:
    settings = get_settings()
    configured = settings.LIVE_PIN.get_secret_value().strip()
    if (
        not configured
        or not x_live_pin
        or not secrets.compare_digest(x_live_pin.strip().encode(), configured.encode())
    ):
        logger.info("live_pin_missing_or_invalid")
        return False

    _rate_limiter.check_and_consume(settings.LIVE_RATE_PER_MIN)
    return True


def select_provider(provider: AIProvider, *, allow_live: bool) -> AIProvider:
    """Canlı çağrı izni yoksa `LiveAIProvider` yerine önbellek/demo sağlayıcıyı seçer."""
    if not allow_live and isinstance(provider, LiveAIProvider):
        return CacheOrDemoOnlyProvider()
    return provider
