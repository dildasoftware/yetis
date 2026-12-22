import json
import logging

import httpx
import pytest
from fastapi.testclient import TestClient

from app.ai import LiveAIProvider, cache_key, render_prompt
from app.config import get_settings
from app.db import get_conn, init_db
from app.main import create_app
from app.routers.packages import get_ai_provider
from app.schemas.package import MatchResult
from app.security import CacheOrDemoOnlyProvider, reset_rate_limiter
from tests.school_client import teacher_client

SECRET_PIN = "secret-pin-42"
WRONG_PIN = "bad-pin-99"


@pytest.fixture(autouse=True)
def _clean_rate_limiter():
    reset_rate_limiter()
    yield
    reset_rate_limiter()


def _configure_live(monkeypatch, *, rate_limit: int = 10) -> None:
    monkeypatch.setenv("DEMO_MODE", "0")
    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("AI_API_KEY", "test-api-key-live-pin")
    monkeypatch.setenv("MODEL_GENERATE", "gemini-3.5-flash-lite")
    monkeypatch.setenv("MODEL_CHECK", "gemini-3.5-flash-lite")
    monkeypatch.setenv("LIVE_PIN", SECRET_PIN)
    monkeypatch.setenv("LIVE_RATE_PER_MIN", str(rate_limit))
    get_settings.cache_clear()


def _live_client(transport: httpx.AsyncBaseTransport) -> TestClient:
    app = create_app()
    provider = LiveAIProvider(settings=get_settings(), transport=transport)
    app.dependency_overrides[get_ai_provider] = lambda: provider
    return teacher_client(app)


def _gemini_envelope(payload: dict) -> dict:
    return {"candidates": [{"content": {"parts": [{"text": json.dumps(payload)}]}}]}


def test_jury_only_selects_gemini_for_a_teacher_with_private_pin(monkeypatch):
    from unittest.mock import AsyncMock

    from app.routers import packages

    _configure_live(monkeypatch)
    monkeypatch.setenv("DEMO_MODE", "1")
    monkeypatch.setenv("JURY_LIVE_PACKAGES", "1")
    get_settings.cache_clear()
    app = create_app()
    app.state.public_demo = True
    reserve = AsyncMock()
    app.state.reserve_live_package = reserve
    calls = []

    def upstream(request):
        calls.append(request.url.path)
        return httpx.Response(503, json={})

    monkeypatch.setattr(
        packages,
        "LiveAIProvider",
        lambda settings: LiveAIProvider(settings, transport=httpx.MockTransport(upstream)),
    )
    with teacher_client(app) as client:
        slot = {"slot_id": "MON-2-6A", "date": "2026-12-14"}
        url = "/api/v1/packages/generate?regenerate=true"
        assert client.get("/api/v1/health").json()["ai_ready"]
        assert client.post(url, json=slot).json()["quality"]["mode"] == "DEMO"
        assert client.post(url, json=slot, headers={"X-Live-Pin": "1"}).status_code == 403
        assert not calls
        reserve.assert_not_awaited()
        response = client.post(url, json=slot, headers={"X-Live-Pin": SECRET_PIN})
        assert response.status_code == 503
        assert len(calls) == 1
        reserve.assert_awaited_once_with(get_settings().LIVE_RATE_PER_MIN)


def test_missing_pin_uses_demo_fixture_without_calling_live_api(monkeypatch):
    _configure_live(monkeypatch)
    http_calls = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal http_calls
        http_calls += 1
        return httpx.Response(500, json={"error": "should not be called"})

    with _live_client(httpx.MockTransport(handler)) as client:
        res = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
        )
    assert res.status_code == 200
    assert res.json()["id"] == "PKG-2026-12-14-MON-2-6A"
    assert http_calls == 0


@pytest.mark.parametrize("setting", ["", "   "])
def test_empty_server_pin_disables_live_requests(monkeypatch, setting):
    from app.security import require_live_pin

    _configure_live(monkeypatch)
    monkeypatch.setenv("LIVE_PIN", setting)
    get_settings.cache_clear()
    assert not require_live_pin(None)
    assert not require_live_pin(SECRET_PIN)


def test_wrong_pin_blocks_live_call_and_never_leaks_pin(monkeypatch, caplog):
    _configure_live(monkeypatch)
    http_calls = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal http_calls
        http_calls += 1
        return httpx.Response(500, json={"error": "should not be called"})

    with _live_client(httpx.MockTransport(handler)) as client:
        note_res = client.post(
            "/api/v1/notes",
            json={
                "slot_id": "MON-2-6A",
                "date": "2026-12-14",
                "text": "Önbellekte ve fixture içinde olmayan yepyeni bir ders notu.",
            },
        )
        assert note_res.status_code == 200

        with caplog.at_level(logging.INFO, logger="yetis.security"):
            res = client.post(
                "/api/v1/packages/generate",
                json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
                headers={"X-Live-Pin": WRONG_PIN},
            )

    assert res.status_code == 503
    assert res.json()["error"]["code"] == "AI_UNAVAILABLE"
    assert http_calls == 0
    assert SECRET_PIN not in res.text
    assert WRONG_PIN not in res.text
    assert SECRET_PIN not in caplog.text
    assert WRONG_PIN not in caplog.text


def test_valid_pin_allows_live_call_and_enforces_rate_limit(monkeypatch):
    _configure_live(monkeypatch, rate_limit=2)
    http_calls = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal http_calls
        http_calls += 1
        return httpx.Response(
            200,
            json=_gemini_envelope(
                {
                    "outcome_id": "MAT.6.1.2",
                    "confidence": "high",
                    "evidence_quote": "özel not denemesi",
                }
            ),
        )

    with _live_client(httpx.MockTransport(handler)) as client:
        # Özel not fixture'da olmadığı için ilk istek gerçekten canlı sağlayıcıya ulaşır.
        client.post(
            "/api/v1/notes",
            json={
                "slot_id": "MON-2-6A",
                "date": "2026-12-14",
                "text": "Canlı PIN testi için özel not denemesi.",
            },
        )
        headers = {"X-Live-Pin": SECRET_PIN}

        r1 = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
            headers=headers,
        )
        assert (
            r1.status_code == 502
        )  # match_outcome geçti, generate_package için sahte yanıt uyumsuz
        assert http_calls >= 1
        calls_before_limit = http_calls

        r2 = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
            headers=headers,
        )
        assert r2.status_code == 502
        calls_at_limit = http_calls
        assert calls_at_limit >= calls_before_limit

        r3 = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
            headers=headers,
        )
        assert r3.status_code == 503
        assert r3.json()["error"]["code"] == "AI_UNAVAILABLE"
        assert r3.json()["error"]["details"]["reason"] == "rate_limit"
        assert http_calls == calls_at_limit


async def test_cache_or_demo_provider_reads_sqlite_ai_cache(tmp_path):
    init_db()
    variables = {
        "grade": "6",
        "subject": "MATH",
        "note_text": "Sadece önbellekte bulunan test notu.",
        "outcomes_json": '[{"id": "MAT.6.1.2", "text": "bölünebilme"}]',
    }
    prompt = render_prompt("match_outcome", variables)
    key = cache_key("match_outcome", prompt)
    cached_json = json.dumps(
        {
            "outcome_id": "MAT.6.1.2",
            "confidence": "high",
            "evidence_quote": "Sadece önbellekte",
        }
    )

    conn = get_conn()
    try:
        conn.execute(
            "INSERT INTO ai_cache (key, task, response, created_at) VALUES (?, ?, ?, ?)",
            (key, "match_outcome", cached_json, "2026-12-19T00:00:00+00:00"),
        )
        conn.commit()
    finally:
        conn.close()

    provider = CacheOrDemoOnlyProvider(fixtures_dir=tmp_path / "empty_fixtures")
    result = await provider.complete_json("match_outcome", "match_outcome", variables, MatchResult)
    assert result.outcome_id == "MAT.6.1.2"
