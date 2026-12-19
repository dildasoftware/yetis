import logging
import re
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import TypeVar

import httpx
from pydantic import BaseModel, ValidationError

from app.ai.errors import AIBadOutputError, AIUnavailableError
from app.ai.provider import FIXTURES_DIR, cache_key, render_prompt
from app.config import Settings
from app.db import get_conn

T = TypeVar("T", bound=BaseModel)

logger = logging.getLogger("yetis.ai")

GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models"
_CODE_FENCE_RE = re.compile(r"^```(?:json)?\s*(.*?)\s*```$", re.DOTALL | re.IGNORECASE)


def _extract_json_text(raw: str) -> str:
    """Model çıktısındaki olası markdown kod bloğu çitlerini temizler."""
    stripped = raw.strip()
    match = _CODE_FENCE_RE.match(stripped)
    if match:
        return match.group(1).strip()
    return stripped


def _extract_gemini_text(payload: object) -> str:
    """Gemini generateContent yanıtından ilk metin parçasını çıkarır."""
    if not isinstance(payload, dict):
        raise AIUnavailableError("Yapay zekâ servisi beklenmeyen yanıt döndürdü.")
    candidates = payload.get("candidates")
    if not isinstance(candidates, list) or not candidates:
        raise AIUnavailableError("Yapay zekâ servisi boş aday listesi döndürdü.")
    first = candidates[0]
    if not isinstance(first, dict):
        raise AIUnavailableError("Yapay zekâ servisi geçersiz aday döndürdü.")
    content = first.get("content")
    if not isinstance(content, dict):
        raise AIUnavailableError("Yapay zekâ servisi içerik döndürmedi.")
    parts = content.get("parts")
    if not isinstance(parts, list) or not parts:
        raise AIUnavailableError("Yapay zekâ servisi metin parçası döndürmedi.")
    text = parts[0].get("text") if isinstance(parts[0], dict) else None
    if not isinstance(text, str) or not text.strip():
        raise AIUnavailableError("Yapay zekâ servisi boş metin döndürdü.")
    return _extract_json_text(text)


def _format_validation_error(exc: ValidationError) -> str:
    """Yeniden deneme istemi için kısa ve güvenli doğrulama özeti üretir."""
    items = []
    for err in exc.errors()[:5]:
        loc = ".".join(str(part) for part in err["loc"]) or "kök"
        items.append(f"{loc}: {err['msg']}")
    return "; ".join(items)


def _read_cache(key: str) -> str | None:
    conn = get_conn()
    try:
        row = conn.execute("SELECT response FROM ai_cache WHERE key = ?", (key,)).fetchone()
        return str(row["response"]) if row is not None else None
    finally:
        conn.close()


def _write_cache(key: str, task: str, response_json: str) -> None:
    conn = get_conn()
    try:
        now = datetime.now(UTC).isoformat()
        conn.execute(
            "INSERT OR REPLACE INTO ai_cache (key, task, response, created_at) VALUES (?, ?, ?, ?)",
            (key, task, response_json, now),
        )
        conn.commit()
    finally:
        conn.close()


class LiveAIProvider:
    """Gemini REST API üzerinden çalışan, önbellekli ve tek yeniden denemeli sağlayıcı."""

    def __init__(
        self,
        settings: Settings,
        fixtures_dir: Path = FIXTURES_DIR,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._settings = settings
        self._fixtures_dir = fixtures_dir
        self._transport = transport

    def _select_model(self, task: str) -> str:
        if task == "generate_package":
            return self._settings.MODEL_GENERATE.strip()
        return self._settings.MODEL_CHECK.strip()

    def _require_ready(self, task: str) -> tuple[str, str]:
        provider_name = self._settings.AI_PROVIDER.strip().lower()
        api_key = self._settings.AI_API_KEY.get_secret_value().strip()
        model = self._select_model(task)
        if provider_name != "gemini" or not api_key or not model:
            raise AIUnavailableError("Canlı yapay zekâ ayarları eksik veya desteklenmiyor.")
        return api_key, model

    async def _request_gemini(self, model: str, api_key: str, prompt: str) -> str:
        url = f"{GEMINI_API_BASE}/{model}:generateContent"
        headers = {"Content-Type": "application/json", "x-goog-api-key": api_key}
        body = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseMimeType": "application/json", "temperature": 0.2},
        }
        try:
            async with httpx.AsyncClient(
                timeout=self._settings.AI_TIMEOUT_S,
                transport=self._transport,
            ) as client:
                response = await client.post(url, headers=headers, json=body)
        except httpx.TimeoutException as exc:
            raise AIUnavailableError("Yapay zekâ servisi zaman aşımına uğradı.") from exc
        except httpx.RequestError as exc:
            raise AIUnavailableError("Yapay zekâ servisine bağlanılamadı.") from exc

        if response.status_code >= 400:
            raise AIUnavailableError(
                "Yapay zekâ servisi hata döndürdü.",
                details={"status_code": response.status_code},
            )
        try:
            payload = response.json()
        except ValueError as exc:
            raise AIUnavailableError("Yapay zekâ servisi geçersiz JSON zarfı döndürdü.") from exc
        return _extract_gemini_text(payload)

    def _record_fixture(self, key: str, response_json: str) -> None:
        if not self._settings.RECORD_FIXTURES:
            return
        self._fixtures_dir.mkdir(parents=True, exist_ok=True)
        (self._fixtures_dir / f"{key}.json").write_text(response_json, encoding="utf-8")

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

        cached = _read_cache(key)
        if cached is not None:
            try:
                parsed = schema.model_validate_json(cached)
                elapsed_ms = int((time.monotonic() - started) * 1000)
                logger.info("ai_call task=%s duration_ms=%d result=cache_hit", task, elapsed_ms)
                return parsed
            except ValidationError:
                pass  # Bozuk önbellek kaydı yoksayılır, canlıdan tazelenir.

        api_key, model = self._require_ready(task)
        result_label = "unavailable"
        try:
            raw_text = await self._request_gemini(model, api_key, prompt)
            try:
                parsed = schema.model_validate_json(raw_text)
                result_label = "ok"
            except ValidationError as first_err:
                retry_prompt = (
                    f"{prompt}\n\n# Önceki yanıt şemaya uymadı\n"
                    f"Hata: {_format_validation_error(first_err)}\n"
                    "Lütfen yalnızca şemaya uyan geçerli JSON döndür."
                )
                retry_text = await self._request_gemini(model, api_key, retry_prompt)
                try:
                    parsed = schema.model_validate_json(retry_text)
                    result_label = "retry_ok"
                except ValidationError as second_err:
                    result_label = "bad_output"
                    raise AIBadOutputError(
                        "Yapay zekâ yanıtı şemaya uymuyor.",
                        details={"validation": _format_validation_error(second_err)},
                    ) from second_err

            serialized = parsed.model_dump_json(indent=2)
            _write_cache(key, task, serialized)
            self._record_fixture(key, serialized)
            return parsed
        finally:
            elapsed_ms = int((time.monotonic() - started) * 1000)
            logger.info("ai_call task=%s duration_ms=%d result=%s", task, elapsed_ms, result_label)
