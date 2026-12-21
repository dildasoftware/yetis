import asyncio
import json
import re
from fractions import Fraction

from pydantic import BaseModel, Field

from app.ai import AIBadOutputError, AIProvider, AIUnavailableError, get_provider
from app.schemas.common import CheckId
from app.schemas.package import CheckResult, Finding, PackageDraft, Question
from app.services.quality.base import CheckContext, lower_tr

_DIVISIBILITY_RE = re.compile(
    r"\b(\d+)\s*(?:ile|['’]?(?:e|a|ye|ya))\s*(?:tam\s+)?(bölünmez|bölünür|bölünebilir)\b"
)
_FRACTION_EXPR_RE = re.compile(r"(\d+)\s*/\s*(\d+)\s*([+\-−])\s*(\d+)\s*/\s*(\d+)")
_INT_OP_RE = re.compile(r"(-?\d+)\s*([+\-−*×·/÷])\s*(-?\d+)")
_INT_CHOICE_RE = re.compile(r"-?\d+")
_FRACTION_CHOICE_RE = re.compile(r"(-?\d+)\s*/\s*(\d+)")


class _SolveResponse(BaseModel):
    answer_index: int = Field(ge=-1, le=3)
    reason: str = ""


def _parse_int_choices(choices: list[str]) -> list[int] | None:
    parsed: list[int] = []
    for choice in choices:
        if not _INT_CHOICE_RE.fullmatch(choice.strip()):
            return None
        parsed.append(int(choice.strip()))
    return parsed


def _parse_fraction_choices(choices: list[str]) -> list[Fraction] | None:
    parsed: list[Fraction] = []
    for choice in choices:
        stripped = choice.strip()
        frac_match = _FRACTION_CHOICE_RE.fullmatch(stripped)
        if frac_match:
            denom = int(frac_match.group(2))
            if denom == 0:
                return None
            parsed.append(Fraction(int(frac_match.group(1)), denom))
        elif _INT_CHOICE_RE.fullmatch(stripped):
            parsed.append(Fraction(int(stripped), 1))
        else:
            return None
    return parsed


def _single_match(indices: list[int]) -> tuple[bool, int | None]:
    return (True, indices[0]) if len(indices) == 1 else (True, None)


_MISSING_DIGIT_RE = re.compile(
    r"üç basamaklı (?P<number>[0-9a-z]{3}) sayısı (?P<divisor>[1-9][0-9]?) ile "
    r"tam (?:bölünebilmektedir|bölünür)\. buna göre ['’]?(?P<digit>[a-z])['’]? "
    r"yerine hangi rakam gelebilir\?"
)


def _solve_missing_digit(question: Question) -> tuple[bool, int | None] | None:
    match = _MISSING_DIGIT_RE.fullmatch(" ".join(lower_tr(question.text).split()))
    if not match:
        return None
    number, divisor, digit = match.groups()
    choices = [choice.strip() for choice in question.choices]
    if number.count(digit) != 1 or not number.replace(digit, "").isdigit():
        return None
    if not all(re.fullmatch(r"[0-9]", choice) for choice in choices):
        return None
    candidates = [number.replace(digit, choice) for choice in choices]
    return _single_match(
        [i for i, n in enumerate(candidates) if n[0] != "0" and int(n) % int(divisor) == 0]
    )


def _solve_divisibility(question: Question) -> tuple[bool, int | None] | None:
    norm = lower_tr(question.text)
    if "hangi" not in norm:
        return None
    match = _DIVISIBILITY_RE.search(norm)
    if match is None or len(re.findall(r"\d+", norm)) != 1 or norm[match.end() :].strip(" ?!."):
        return None
    choices = _parse_int_choices(question.choices)
    if choices is None:
        return None
    divisor = int(match.group(1))
    if divisor == 0:
        return (True, None)
    negated = match.group(2) == "bölünmez"
    indices = [i for i, value in enumerate(choices) if (value % divisor == 0) ^ negated]
    return _single_match(indices)


def _solve_fraction_op(question: Question) -> tuple[bool, int | None] | None:
    match = _FRACTION_EXPR_RE.search(question.text)
    if match is None:
        return None
    choices = _parse_fraction_choices(question.choices)
    if choices is None:
        return None
    d1, d2 = int(match.group(2)), int(match.group(5))
    if d1 == 0 or d2 == 0:
        return (True, None)
    left = Fraction(int(match.group(1)), d1)
    right = Fraction(int(match.group(4)), d2)
    expected = left + right if match.group(3) == "+" else left - right
    indices = [i for i, value in enumerate(choices) if value == expected]
    return _single_match(indices)


def _solve_int_op(question: Question) -> tuple[bool, int | None] | None:
    matches = _INT_OP_RE.findall(question.text)
    if len(matches) != 1:
        return None
    choices = _parse_int_choices(question.choices)
    if choices is None:
        return None
    a_str, op, b_str = matches[0]
    a, b = int(a_str), int(b_str)
    if op == "+":
        expected = a + b
    elif op in ("-", "−"):
        expected = a - b
    elif op in ("*", "×", "·"):
        expected = a * b
    else:
        if b == 0 or a % b != 0:
            return (True, None)
        expected = a // b
    indices = [i for i, value in enumerate(choices) if value == expected]
    return _single_match(indices)


def solve_by_rule(question: Question) -> tuple[bool, int | None]:
    """Desteklenen matematik kalıplarını yapay zekâ kullanmadan çözer."""
    choices = [" ".join(choice.split()) for choice in question.choices]
    if choices.count(choices[question.answer_index]) > 1:
        return True, None
    digit = _solve_missing_digit(question)
    if digit is not None:
        return digit
    if "yerine hangi rakam" in lower_tr(question.text):
        # Substituting a digit is a different operation from dividing each choice.
        return (False, None)
    div = _solve_divisibility(question)
    if div is not None:
        return div
    frac = _solve_fraction_op(question)
    if frac is not None:
        return frac
    int_op = _solve_int_op(question)
    if int_op is not None:
        return int_op
    return (False, None)


async def _solve_with_ai(
    question: Question,
    pkg: PackageDraft,
    ctx: CheckContext,
    provider: AIProvider,
) -> tuple[str, Finding | None, bool]:
    # Cevap anahtarı bağımsız çözüme ASLA gönderilmez.
    try:
        resp = await provider.complete_json(
            "solve_question",
            "solve_question",
            {
                "grade": str(pkg.grade),
                "subject": ctx.subject,
                "question_text": question.text,
                "choices_json": json.dumps(question.choices, ensure_ascii=False),
            },
            _SolveResponse,
        )
    except AIUnavailableError:
        return (
            "UNKNOWN",
            Finding(
                message=f"{question.id} yapay zekâya ulaşılamadığı için denetlenemedi.",
                evidence=question.text,
            ),
            True,
        )
    except AIBadOutputError:
        return (
            "UNKNOWN",
            Finding(
                message=f"{question.id} bağımsız çözüm yanıtı geçersiz olduğu için doğrulanamadı.",
                evidence=question.text,
            ),
            False,
        )

    if resp.answer_index == -1:
        return (
            "FAIL",
            Finding(
                message=f"{question.id} için tek bir doğru cevap belirlenemedi.",
                evidence=question.text,
            ),
            False,
        )
    if resp.answer_index != question.answer_index:
        chosen = question.choices[question.answer_index]
        expected = question.choices[resp.answer_index]
        return (
            "FAIL",
            Finding(
                message=(
                    f"{question.id} için seçili anahtar ({chosen}) bağımsız çözümle uyuşmuyor. "
                    f"Doğru cevap {expected} olmalı."
                ),
                evidence=chosen,
            ),
            False,
        )
    return ("PASS", None, False)


async def run_answer_check(
    pkg: PackageDraft,
    ctx: CheckContext,
    provider: AIProvider | None = None,
) -> tuple[CheckResult, bool]:
    """Cevap anahtarlarını önce kuralla, kalıp dışını paralel YZ çağrısıyla denetler."""
    findings: list[Finding] = []
    has_fail = False
    has_unknown = False
    had_ai_unavailable = False
    unmatched: list[Question] = []

    for q in pkg.questions:
        matched, rule_idx = solve_by_rule(q)
        if not matched:
            unmatched.append(q)
            continue
        if rule_idx is None:
            has_fail = True
            findings.append(
                Finding(
                    message=f"{q.id} için kuralla tek bir doğru seçenek bulunamadı.",
                    evidence=q.text,
                )
            )
        elif rule_idx != q.answer_index:
            has_fail = True
            findings.append(
                Finding(
                    message=(
                        f"{q.id} için seçili anahtar ({q.choices[q.answer_index]}) hatalı. "
                        f"Doğru cevap {q.choices[rule_idx]} olmalı."
                    ),
                    evidence=q.choices[q.answer_index],
                )
            )

    if unmatched:
        active_provider = provider or get_provider(ctx.settings)
        ai_results = await asyncio.gather(
            *(_solve_with_ai(q, pkg, ctx, active_provider) for q in unmatched)
        )
        for status, finding, unavailable in ai_results:
            if unavailable:
                had_ai_unavailable = True
            if status == "FAIL":
                has_fail = True
            elif status == "UNKNOWN":
                has_unknown = True
            if finding is not None:
                findings.append(finding)

    final_status = "FAIL" if has_fail else "UNKNOWN" if has_unknown else "PASS"
    return CheckResult(id="ANSWER", status=final_status, findings=findings), had_ai_unavailable


class AnswerCheck:
    id: CheckId = "ANSWER"

    def __init__(self, provider: AIProvider | None = None) -> None:
        self._provider = provider

    async def run(self, pkg: PackageDraft, ctx: CheckContext) -> CheckResult:
        result, _ = await run_answer_check(pkg, ctx, provider=self._provider)
        return result
