from typing import TypeVar

from pydantic import BaseModel

from app.ai import AIUnavailableError, render_prompt
from app.schemas.package import MatchResult, PackageDraft, Question
from app.services.quality.answer_check import run_answer_check, solve_by_rule
from app.services.quality.base import CheckContext

T = TypeVar("T", bound=BaseModel)


def test_missing_digit_is_substituted_before_checking_divisibility():
    text = (
        "Üç basamaklı 25A sayısı 3 ile tam bölünebilmektedir. "
        "Buna göre 'A' yerine hangi rakam gelebilir?"
    )
    question = _q("Q1", text, ["1", "2", "3", "4"], 1)
    assert solve_by_rule(question) == (True, 1)
    assert solve_by_rule(question.model_copy(update={"choices": ["2", "5", "3", "4"]})) == (
        True,
        None,
    )
    assert solve_by_rule(question.model_copy(update={"text": text + " İkinci koşulu düşün."})) == (
        False,
        None,
    )


class _FakeProvider:
    def __init__(self, payload: dict | None = None, *, fail_unavailable: bool = False) -> None:
        self._payload = payload or {"answer_index": 0, "reason": "Deneme."}
        self._fail_unavailable = fail_unavailable
        self.calls: list[tuple[str, str]] = []

    async def complete_json(
        self,
        task: str,
        prompt_name: str,
        variables: dict[str, str],
        schema: type[T],
    ) -> T:
        rendered = render_prompt(prompt_name, variables)
        self.calls.append((task, rendered))
        if self._fail_unavailable:
            raise AIUnavailableError()
        return schema.model_validate(self._payload)


def _draft(questions: list[Question]) -> PackageDraft:
    return PackageDraft(
        slot_id="MON-2-6A",
        date="2026-12-14",
        subject="MATH",
        grade=6,
        match=MatchResult(outcome_id="MAT.6.1.2", confidence="high"),
        reading_level="simple",
        summary="Bölünebilme kuralları özeti.",
        questions=questions,
    )


def _q(qid: str, text: str, choices: list[str], answer_index: int) -> Question:
    return Question(
        id=qid,
        text=text,
        choices=choices,
        answer_index=answer_index,
        hint="Tekrar kontrol et.",
        steps=["Adım 1."],
    )


async def test_divisibility_rule_catches_wrong_key_without_ai():
    q1 = _q("Q1", "Hangi sayı 3 ile tam bölünür?", ["214", "315", "422", "106"], 0)
    q2 = _q("Q2", "Hangi sayı 3'e tam bölünür?", ["10", "15", "22", "31"], 1)
    q3 = _q("Q3", "Hangi sayı 9’a bölünmez?", ["18", "27", "36", "40"], 3)
    fake = _FakeProvider()

    res, unavail = await run_answer_check(
        _draft([q1, q2, q3]), CheckContext(subject="MATH"), provider=fake
    )
    assert unavail is False
    assert fake.calls == []
    assert res.status == "FAIL"
    assert len(res.findings) == 1
    assert res.findings[0].evidence == "214"
    assert "315" in res.findings[0].message


async def test_fraction_and_int_ops_solved_by_rule_without_ai():
    q1 = _q("Q1", "2/7 + 3/7 işleminin sonucu nedir?", ["4/7", "5/7", "6/7", "1/7"], 1)
    q2 = _q("Q2", "5/8 - 2/8 farkı kaçtır?", ["1/8", "2/8", "3/8", "4/8"], 0)
    q3 = _q("Q3", "12 × 4 işleminin sonucu kaçtır?", ["36", "44", "48", "52"], 2)
    fake = _FakeProvider()

    res, unavail = await run_answer_check(
        _draft([q1, q2, q3]), CheckContext(subject="MATH"), provider=fake
    )
    assert unavail is False
    assert fake.calls == []
    assert res.status == "FAIL"
    assert res.findings[0].evidence == "1/8"
    assert "3/8" in res.findings[0].message


def test_multiple_divisors_require_an_independent_solution():
    question = _q("Q1", "Hangi sayı hem 2 hem de 3 ile tam bölünür?", ["6", "9", "8", "5"], 0)
    assert solve_by_rule(question) == (False, None)


def test_rule_detects_multiple_correct_choices():
    q = _q("Q1", "Hangi sayı 2 ile tam bölünür?", ["12", "14", "15", "17"], 0)
    matched, idx = solve_by_rule(q)
    assert matched is True
    assert idx is None


async def test_unmatched_question_goes_to_ai_without_answer_key():
    q1 = _q("Q1", "Hangi sayı 3 ile tam bölünür?", ["214", "315", "422", "106"], 1)
    q2 = _q("Q2", "Sözel bir bölünebilme problemi?", ["A", "B", "C", "D"], 0)
    q3 = _q("Q3", "Hangi sayı 9 ile tam bölünür?", ["243", "245", "251", "256"], 0)

    # Uyuşmazlık -> FAIL
    fail_provider = _FakeProvider({"answer_index": 2, "reason": "C doğru."})
    res_fail, unavail = await run_answer_check(
        _draft([q1, q2, q3]), CheckContext(subject="MATH"), provider=fail_provider
    )
    assert unavail is False
    assert len(fail_provider.calls) == 1
    task, prompt = fail_provider.calls[0]
    assert task == "solve_question"
    assert "answer_index" in prompt  # yalnız çıktı şema örneğinde geçer
    assert '"answer_index": 0' in prompt  # gerçek anahtar şablon dışından gönderilmez
    assert res_fail.status == "FAIL"
    assert res_fail.findings[0].evidence == "A"

    # Model -1: no unique correct answer.
    unk_provider = _FakeProvider({"answer_index": -1, "reason": "Belirsiz."})
    res_unk, unavail_unk = await run_answer_check(
        _draft([q1, q2, q3]), CheckContext(subject="MATH"), provider=unk_provider
    )
    assert unavail_unk is False
    assert res_unk.status == "FAIL"

    # AIUnavailableError -> UNKNOWN + unavail=True
    down_provider = _FakeProvider(fail_unavailable=True)
    res_down, unavail_down = await run_answer_check(
        _draft([q1, q2, q3]), CheckContext(subject="MATH"), provider=down_provider
    )
    assert unavail_down is True
    assert res_down.status == "UNKNOWN"
