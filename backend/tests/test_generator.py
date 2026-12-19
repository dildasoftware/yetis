import json
from pathlib import Path

import httpx
import pytest

from app import seed
from app.ai import AIBadOutputError, LiveAIProvider, render_prompt
from app.config import Settings
from app.db import init_db
from app.schemas.package import PackageDraft
from app.services.generator import generate_package


def _live_settings(tmp_path: Path) -> Settings:
    return Settings(
        DEMO_MODE=False,
        AI_PROVIDER="gemini",
        AI_API_KEY="test-key-t10",
        MODEL_GENERATE="gemini-3.8-flash",
        MODEL_CHECK="gemini-3.5-flash-lite",
        AI_TIMEOUT_S=5,
        DB_PATH=tmp_path / "test.sqlite3",
    )


def _gemini_envelope(payload: dict) -> dict:
    return {"candidates": [{"content": {"parts": [{"text": json.dumps(payload)}]}}]}


def _valid_payload(summary: str = "Kısa özet. Örnek: 123 sayısı 3 ile bölünür.") -> dict:
    return {
        "summary": summary,
        "questions": [
            {
                "id": "Q1",
                "type": "choice",
                "text": "Hangisi 3 ile tam bölünür?",
                "choices": ["124", "315", "202", "413"],
                "answer_index": 1,
                "hint": "Rakamları toplamına bak.",
                "steps": ["3 + 1 + 5 = 9.", "9 sayısı 3'ün katıdır."],
            },
            {
                "id": "Q2",
                "type": "choice",
                "text": "Hangisi 2 ile tam bölünür?",
                "choices": ["13", "25", "48", "71"],
                "answer_index": 2,
                "hint": "Birler basamağına bak.",
                "steps": ["48 çift sayıdır.", "2 ile tam bölünür."],
            },
            {
                "id": "Q3",
                "type": "choice",
                "text": "Hangisi 5 ile tam bölünür?",
                "choices": ["14", "22", "37", "65"],
                "answer_index": 3,
                "hint": "Son rakama bak.",
                "steps": ["Son rakamı 5'tir.", "5 ile tam bölünür."],
            },
        ],
    }


def _math_outcome():
    return next(o for o in seed.load_outcomes() if o.id == "MAT.6.1.2")


async def test_generate_package_valid_and_no_pii_in_prompt(tmp_path):
    init_db()
    outcome = _math_outcome()
    note_text = "3 ile bölünebilme, rakamları toplama yöntemi, market fişi örneği."
    seen_bodies: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen_bodies.append(request.content.decode("utf-8"))
        return httpx.Response(200, json=_gemini_envelope(_valid_payload()))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )

    draft = await generate_package(outcome, note_text, 6, "MATH", provider=provider)
    assert isinstance(draft, PackageDraft)
    assert len(draft.questions) == 3
    assert [q.id for q in draft.questions] == ["Q1", "Q2", "Q3"]
    assert draft.match.outcome_id == "MAT.6.1.2"

    rendered = render_prompt(
        "generate_package",
        {
            "grade": "6",
            "subject": "MATH",
            "outcome_text": outcome.text,
            "note_text": note_text,
            "reading_level": "simple",
        },
    )
    for forbidden in ("Ahmet", "Elif", "S6A-", "devamsız"):
        assert forbidden not in rendered
        assert forbidden not in seen_bodies[0]


async def test_generate_package_retries_when_only_two_questions(tmp_path):
    init_db()
    outcome = _math_outcome()
    attempts = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            bad = _valid_payload()
            bad["questions"] = bad["questions"][:2]
            return httpx.Response(200, json=_gemini_envelope(bad))
        return httpx.Response(200, json=_gemini_envelope(_valid_payload()))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )
    draft = await generate_package(outcome, "3 ile bölünebilme", 6, "MATH", provider=provider)
    assert attempts == 2
    assert len(draft.questions) == 3


async def test_generate_package_retries_on_duplicate_choices_with_whitespace(tmp_path):
    init_db()
    outcome = _math_outcome()
    attempts = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            bad = _valid_payload()
            bad["questions"][0]["choices"] = ["315", "315 ", "202", "413"]
            return httpx.Response(200, json=_gemini_envelope(bad))
        return httpx.Response(200, json=_gemini_envelope(_valid_payload()))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )
    draft = await generate_package(outcome, "3 ile bölünebilme", 6, "MATH", provider=provider)
    assert attempts == 2
    assert draft.questions[0].choices[0] == "124"


async def test_generate_package_retries_when_hint_reveals_answer(tmp_path):
    init_db()
    outcome = _math_outcome()
    attempts = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        if attempts == 1:
            bad = _valid_payload()
            bad["questions"][0]["hint"] = "Doğru cevap 315 sayısıdır."
            return httpx.Response(200, json=_gemini_envelope(bad))
        return httpx.Response(200, json=_gemini_envelope(_valid_payload()))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )
    draft = await generate_package(outcome, "3 ile bölünebilme", 6, "MATH", provider=provider)
    assert attempts == 2
    assert "315" not in draft.questions[0].hint


async def test_generate_package_raises_bad_output_after_second_failure(tmp_path):
    init_db()
    outcome = _math_outcome()
    attempts = 0

    def handler(_: httpx.Request) -> httpx.Response:
        nonlocal attempts
        attempts += 1
        bad = _valid_payload()
        bad["questions"][0]["id"] = "S1"
        return httpx.Response(200, json=_gemini_envelope(bad))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )
    with pytest.raises(AIBadOutputError):
        await generate_package(outcome, "3 ile bölünebilme", 6, "MATH", provider=provider)
    assert attempts == 2


async def test_generate_package_allows_long_summary_for_language_check(tmp_path):
    init_db()
    outcome = _math_outcome()
    long_summary = " ".join(["kelime"] * 220)

    def handler(_: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json=_gemini_envelope(_valid_payload(summary=long_summary)))

    provider = LiveAIProvider(
        settings=_live_settings(tmp_path),
        fixtures_dir=tmp_path / "fixtures",
        transport=httpx.MockTransport(handler),
    )
    draft = await generate_package(outcome, "3 ile bölünebilme", 6, "MATH", provider=provider)
    assert len(draft.summary.split()) == 220
