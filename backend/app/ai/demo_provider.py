import logging
import time
from pathlib import Path
from typing import TypeVar

from pydantic import BaseModel, ValidationError

from app.ai.errors import AIBadOutputError, AIUnavailableError
from app.ai.provider import FIXTURES_DIR, cache_key, render_prompt

T = TypeVar("T", bound=BaseModel)

logger = logging.getLogger("yetis.ai")


class DemoAIProvider:
    """Önceden kaydedilmiş fixture dosyalarını okuyan çevrimdışı sağlayıcı."""

    def __init__(self, fixtures_dir: Path = FIXTURES_DIR) -> None:
        self._fixtures_dir = fixtures_dir

    async def complete_json(
        self,
        task: str,
        prompt_name: str,
        variables: dict[str, str],
        schema: type[T],
    ) -> T:
        started = time.monotonic()
        prompt = render_prompt(prompt_name, variables)
        key = cache_key(task, prompt)
        fixture_path = self._fixtures_dir / f"{key}.json"

        if not fixture_path.is_file():
            elapsed_ms = int((time.monotonic() - started) * 1000)
            logger.info("ai_call task=%s duration_ms=%d result=demo_miss", task, elapsed_ms)
            raise AIUnavailableError("Bu girdi için demo kaydı yok.")

        raw = fixture_path.read_text(encoding="utf-8")
        try:
            parsed = schema.model_validate_json(raw)
        except ValidationError as exc:
            elapsed_ms = int((time.monotonic() - started) * 1000)
            logger.info("ai_call task=%s duration_ms=%d result=demo_bad", task, elapsed_ms)
            raise AIBadOutputError("Demo kaydı geçerli şemaya uymuyor.") from exc

        elapsed_ms = int((time.monotonic() - started) * 1000)
        logger.info("ai_call task=%s duration_ms=%d result=demo_hit", task, elapsed_ms)
        return parsed
