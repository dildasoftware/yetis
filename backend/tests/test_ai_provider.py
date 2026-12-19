import json
import logging
from pathlib import Path

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.ai import (
    AIBadOutputError,
    AIUnavailableError,
    DemoAIProvider,
    LiveAIProvider,
    cache_key,
    get_provider,
    render_prompt,
)
from app.config import Settings
from app.db import init_db
from app.errors import register_error_handlers
from app.schemas.package import MatchResult

SECRET_KEY = "super-secret-gemini-key-test-123"

MATCH_VARIABLES = {
    "grade": "6",
    "subject": "Matematik",
    "note_text": "Bugün 2, 3 ve 5 ile bölünebilme kurallarını işledik.",
    "outcomes_json": '[{"id": "MAT.6.1.2", "text": "2, 3, 4, 5, 6, 9, 10 ile bölünebilme"}]',
}


def _gemini_envelope(text: str) -> dict:
    return {"candidates": [{"content": {"parts": [{"text": text}]}}]}


def _live_settings(tmp_path: Path, *, record_fixtures: bool = False) -> Settings:
    return Settings(
        DEMO_MODE=False,
        AI_PROVIDER="gemini",
        AI_API_KEY=SECRET_KEY,
        MODEL_GENERATE="gemini-3.8-flash",
        MODEL_CHECK="gemini-3.5-flash-lite",
        AI_TIMEOUT_S=5,
        RECORD_FIXTURES=record_fixtures,
        DB_PATH=tmp_path / "test.sqlite3",
    )


def test_ai_error_envelopes():
    app = FastAPI()
    register_error_handlers(app)

    @app.get("/unavailable")
    def unavailable() -> None:
        raise AIUnavailableError()

    @app.get("/bad-output")
    def bad_output() -> None:
        raise AIBadOutputError()

    client = TestClient(app)

    res_503 = client.get("/unavailable")
    assert res_503.status_code == 503
    assert res_503.json()["error"]["code"] == "AI_UNAVAILABLE"

    res_502 = client.get("/bad-output")
    assert res_502.status_code == 502
    assert res_502.json()["error"]["code"] == "AI_BAD_OUTPUT"


def test_render_prompt_all_templates_and_validation():
    rendered = render_prompt("match_outcome", MATCH_VARIABLES)
    assert "Bugün 2, 3 ve 5 ile bölünebilme" in rendered
    assert '{"outcome_id":' in rendered  # JSON örneği korunmalı

    topic_rendered = render_prompt(
        "topic_check",
        {"outcome_text": "Kazanım", "summary": "Özet", "questions_json": "[]"},
    )
    assert "Sorular (cevap anahtarı yok): []" in topic_rendered

    with pytest.raises(ValueError, match="Bilinmeyen yer tutucular"):
        render_prompt("match_outcome", {**MATCH_VARIABLES, "extra": "x"})

    with pytest.raises(ValueError, match="Eksik yer tutucular"):
        render_prompt("match_outcome", {"grade": "6"})

    with pytest.raises(ValueError, match="Bilinmeyen istem şablonu"):
        render_prompt("../secret", {})


def test_get_provider_switches_by_demo_mode(tmp_path):
    demo = get_provider(Settings(DEMO_MODE=True, DB_PATH=tmp_path / "d.sqlite3"))
    assert isinstance(demo, DemoAIProvider)

    live = get_provider(_live_settings(tmp_path))
    assert isinstance(live, LiveAIProvider)


async def test_live_provider_valid_response_and_cache(tmp_path, caplog):
    init_db()
    calls: list[httpx.Request] = []
    valid_json = json.dumps(
        {
            "outcome_id": "MAT.6.1.2",
            "confidence": "high",
            "evidence_quote": "2, 3 ve 5 ile bölünebilme",
        }
    )

    def handler(request: httpx.Request) -> httpx.Response:
        calls.append(request)
        return httpx.Response(200, json=_gemini_envelope(f"```json\n{valid_json}\n```"))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path, record_fixtures=True),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )

    with caplog.at_level(logging.INFO, logger="yetis.ai"):
        first = await provider.complete_json(
            "match_outcome", "match_outcome", MATCH_VARIABLES, MatchResult
        )
        second = await provider.complete_json(
            "match_outcome", "match_outcome", MATCH_VARIABLES, MatchResult
        )

    assert len(calls) == 1
    assert "gemini-3.5-flash-lite:generateContent" in str(calls[0].url)
    assert calls[0].headers.get("x-goog-api-key") == SECRET_KEY
    assert first.outcome_id == "MAT.6.1.2"
    assert second == first
    assert SECRET_KEY not in caplog.text

    # Fixture kaydedilmiş olmalı ve DemoAIProvider aynı girdiyi okuyabilmeli
    demo = DemoAIProvider(fixtures_dir=tmp_path / "fixtures")
    demo_result = await demo.complete_json(
        "match_outcome", "match_outcome", MATCH_VARIABLES, MatchResult
    )
    assert demo_result == first


async def test_live_provider_selects_generate_model_for_generate_package(tmp_path):
    init_db()
    seen_urls: list[str] = []
    valid_json = json.dumps(
        {"outcome_id": "MAT.6.1.2", "confidence": "high", "evidence_quote": "bölünebilme"}
    )

    def handler(request: httpx.Request) -> httpx.Response:
        seen_urls.append(str(request.url))
        return httpx.Response(200, json=_gemini_envelope(valid_json))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )
    await provider.complete_json("generate_package", "match_outcome", MATCH_VARIABLES, MatchResult)
    assert "gemini-3.8-flash:generateContent" in seen_urls[0]


async def test_live_provider_retries_once_on_bad_json_then_succeeds(tmp_path):
    init_db()
    attempts = 0
    bodies: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        bodies.append(request.content.decode("utf-8"))
        if attempts == 1:
            return httpx.Response(200, json=_gemini_envelope('{"outcome_id": "MAT.6.1.2"}'))
        valid = json.dumps(
            {
                "outcome_id": "MAT.6.1.2",
                "confidence": "medium",
                "evidence_quote": "bölünebilme kurallarını işledik",
            }
        )
        return httpx.Response(200, json=_gemini_envelope(valid))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )
    result = await provider.complete_json(
        "match_outcome", "match_outcome", MATCH_VARIABLES, MatchResult
    )
    assert attempts == 2
    assert "Önceki yanıt şemaya uymadı" in bodies[1]
    assert result.confidence == "medium"


async def test_live_provider_raises_bad_output_after_two_failures(tmp_path, caplog):
    init_db()
    attempts = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        return httpx.Response(200, json=_gemini_envelope("{bozuk-json"))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )
    with caplog.at_level(logging.INFO, logger="yetis.ai"):
        with pytest.raises(AIBadOutputError) as exc_info:
            await provider.complete_json(
                "match_outcome", "match_outcome", MATCH_VARIABLES, MatchResult
            )

    assert attempts == 2
    assert exc_info.value.http_status == 502
    assert SECRET_KEY not in str(exc_info.value)
    assert SECRET_KEY not in caplog.text


async def test_live_provider_timeout_and_5xx_raise_unavailable_without_leaking_key(
    tmp_path, caplog
):
    init_db()

    def timeout_handler(_: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout(f"timeout for {SECRET_KEY}")

    timeout_provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(timeout_handler),
    )
    with caplog.at_level(logging.INFO, logger="yetis.ai"):
        with pytest.raises(AIUnavailableError) as exc_timeout:
            await timeout_provider.complete_json(
                "match_outcome", "match_outcome", MATCH_VARIABLES, MatchResult
            )

    assert exc_timeout.value.http_status == 503
    assert SECRET_KEY not in exc_timeout.value.message
    assert SECRET_KEY not in json.dumps(exc_timeout.value.details)
    assert SECRET_KEY not in caplog.text

    def server_error_handler(_: httpx.Request) -> httpx.Response:
        return httpx.Response(500, json={"error": "internal"})

    err_provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(server_error_handler),
    )
    with pytest.raises(AIUnavailableError) as exc_500:
        await err_provider.complete_json(
            "match_outcome", "match_outcome", MATCH_VARIABLES, MatchResult
        )
    assert exc_500.value.http_status == 503


async def test_demo_provider_missing_fixture_raises_unavailable(tmp_path):
    demo = DemoAIProvider(fixtures_dir=tmp_path / "empty_fixtures")
    with pytest.raises(AIUnavailableError, match="Bu girdi için demo kaydı yok"):
        await demo.complete_json("match_outcome", "match_outcome", MATCH_VARIABLES, MatchResult)


def test_cache_key_is_deterministic():
    p1 = render_prompt("match_outcome", MATCH_VARIABLES)
    assert cache_key("match_outcome", p1) == cache_key("match_outcome", p1)
    assert cache_key("match_outcome", p1) != cache_key("other_task", p1)
