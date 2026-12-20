from typing import TypeVar

from pydantic import BaseModel

from app import seed
from app.ai import render_prompt
from app.services.matching import keyword_match, match_from_weekly_plan, match_outcome

T = TypeVar("T", bound=BaseModel)


class _FakeAIProvider:
    def __init__(self, payload: dict) -> None:
        self._payload = payload
        self.calls = 0
        self.last_prompt = ""

    async def complete_json(
        self,
        task: str,
        prompt_name: str,
        variables: dict[str, str],
        schema: type[T],
    ) -> T:
        self.calls += 1
        self.last_prompt = render_prompt(prompt_name, variables)
        return schema.model_validate(self._payload)


async def test_match_outcome_valid_and_no_pii_in_prompt():
    outcomes = seed.load_outcomes()
    note_text = "3 ile bölünebilme, rakamları toplama yöntemi, market fişi örneği."
    fake = _FakeAIProvider(
        {
            "outcome_id": "MAT.6.1.2",
            "confidence": "high",
            "evidence_quote": "3 ile bölünebilme, rakamları toplama",
        }
    )

    result = await match_outcome(note_text, 6, "MATH", outcomes, provider=fake)
    assert fake.calls == 1
    assert result.outcome_id == "MAT.6.1.2"
    assert result.confidence == "high"
    assert result.is_estimated is False
    # İstemde öğrenci adı, numarası ve devamsızlık bilgisi bulunmamalı
    for forbidden in ("Ahmet", "Elif", "S6A-", "devamsız"):
        assert forbidden not in fake.last_prompt
    # Yalnız 6. sınıf Matematik kazanımları isteme girmeli
    assert "MAT.6.1.2" in fake.last_prompt
    assert "FB.6.6.1" not in fake.last_prompt


async def test_match_outcome_rejects_unknown_outcome_id_without_retry():
    outcomes = seed.load_outcomes()
    fake = _FakeAIProvider(
        {
            "outcome_id": "MAT.6.99.99",
            "confidence": "high",
            "evidence_quote": "bölünebilme",
        }
    )
    result = await match_outcome("Bugün bölünebilme işledik.", 6, "MATH", outcomes, provider=fake)
    assert fake.calls == 1
    assert result.outcome_id is None
    assert result.confidence == "low"


async def test_match_outcome_rejects_quote_not_in_note_without_retry():
    outcomes = seed.load_outcomes()
    fake = _FakeAIProvider(
        {
            "outcome_id": "MAT.6.1.2",
            "confidence": "high",
            "evidence_quote": "notta hiç geçmeyen alıntı",
        }
    )
    result = await match_outcome("Bugün bölünebilme işledik.", 6, "MATH", outcomes, provider=fake)
    assert fake.calls == 1
    assert result.outcome_id is None
    assert result.confidence == "low"


async def test_match_outcome_accepts_turkish_case_and_whitespace_differences():
    outcomes = seed.load_outcomes()
    fake = _FakeAIProvider(
        {
            "outcome_id": "MAT.6.1.2",
            "confidence": "high",
            "evidence_quote": "İKİ   ve   üç   İLE   BÖLÜNEBİLME",
        }
    )
    result = await match_outcome(
        "İki ve üç ile bölünebilme kurallarını işledik.",
        6,
        "MATH",
        outcomes,
        provider=fake,
    )
    assert result.outcome_id == "MAT.6.1.2"
    assert result.confidence == "high"


def test_match_from_weekly_plan_returns_estimated():
    plan = next(p for p in seed.load_weekly_plan() if p.week == "2026-W50" and p.subject == "MATH")
    result = match_from_weekly_plan(plan)
    assert result.outcome_id == "MAT.6.1.1"
    assert result.is_estimated is True
    assert result.confidence == "low"
    assert result.evidence_quote == ""


def test_keyword_match_baseline():
    outcomes = seed.load_outcomes()
    result = keyword_match(
        "3 ile bölünebilme, rakamları toplama yöntemi, market fişi örneği.",
        outcomes,
        grade=6,
        subject="MATH",
    )
    assert result.outcome_id == "MAT.6.1.2"
    assert result.is_estimated is False

    empty = keyword_match("Alakasız bir cümle.", outcomes, grade=6, subject="MATH")
    assert empty.outcome_id is None
