import asyncio
import json
from pathlib import Path
from typing import TypeVar

from pydantic import BaseModel

from app import seed
from app.ai import AIUnavailableError
from app.schemas.package import CheckResult, Package, PackageDraft
from app.services.quality.gate import decide, run_gate

T = TypeVar("T", bound=BaseModel)
REPO_ROOT = Path(__file__).resolve().parents[2]


class _GateFakeProvider:
    def __init__(
        self,
        *,
        topic_response: dict | None = None,
        solve_response: dict | None = None,
        fail_unavailable: bool = False,
        delay_s: float = 0.0,
    ) -> None:
        self._topic = topic_response or {"status": "PASS", "evidence": "", "reason": "Uyumlu."}
        self._solve = solve_response or {"answer_index": 2, "reason": "126 sayısı 3'e bölünür."}
        self._fail_unavailable = fail_unavailable
        self._delay_s = delay_s
        self.calls: list[str] = []
        self.active = 0
        self.max_active = 0

    async def complete_json(
        self,
        task: str,
        prompt_name: str,
        variables: dict[str, str],
        schema: type[T],
    ) -> T:
        del prompt_name, variables
        self.calls.append(task)
        self.active += 1
        self.max_active = max(self.max_active, self.active)
        try:
            if self._delay_s:
                await asyncio.sleep(self._delay_s)
            if self._fail_unavailable:
                raise AIUnavailableError()
            payload = self._topic if task == "topic_check" else self._solve
            return schema.model_validate(payload)
        finally:
            self.active -= 1


def _load_contract_draft(filename: str) -> PackageDraft:
    raw = json.loads((REPO_ROOT / "docs/contracts" / filename).read_text(encoding="utf-8"))
    pkg = Package.model_validate(raw)
    return PackageDraft.model_validate(pkg.model_dump())


def _math_outcome():
    return next(o for o in seed.load_outcomes() if o.id == "MAT.6.1.2")


def test_decide_all_four_rules():
    all_pass = [
        CheckResult(id=cid, status="PASS", findings=[])
        for cid in ("ANSWER", "OUTCOME", "ACCESS", "LANGUAGE", "VISUAL")
    ]
    assert decide(all_pass, "LIVE") == "PASS"
    assert decide(all_pass, "DEMO") == "PASS"
    assert decide(all_pass, "RULES") == "REVIEW"

    visual_fail = [
        c if c.id != "VISUAL" else CheckResult(id="VISUAL", status="FAIL", findings=[])
        for c in all_pass
    ]
    assert decide(visual_fail, "LIVE") == "REVIEW"

    outcome_unknown = [
        c if c.id != "OUTCOME" else CheckResult(id="OUTCOME", status="UNKNOWN", findings=[])
        for c in all_pass
    ]
    assert decide(outcome_unknown, "LIVE") == "REVIEW"

    outcome_fail = [
        c if c.id != "OUTCOME" else CheckResult(id="OUTCOME", status="FAIL", findings=[])
        for c in all_pass
    ]
    assert decide(outcome_fail, "LIVE") == "REJECT"
    assert decide(outcome_fail, "RULES") == "REJECT"


async def test_demo_package_review_v1_returns_review_with_answer_and_visual_fail():
    draft = _load_contract_draft("package_review_v1.json")
    provider = _GateFakeProvider(delay_s=0.02)

    report = await run_gate(draft, _math_outcome(), "MATH", provider=provider)
    assert report.verdict == "REVIEW"
    assert report.mode == "LIVE"

    by_id = {c.id: c for c in report.checks}
    assert by_id["ANSWER"].status == "FAIL"
    assert by_id["VISUAL"].status == "FAIL"
    assert by_id["OUTCOME"].status == "PASS"
    assert by_id["ACCESS"].status == "PASS"
    assert by_id["LANGUAGE"].status == "PASS"

    # Q1 ve Q3 kuralla çözülür; yalnız topic_check + Q2 solve_question çağrılır.
    assert sorted(provider.calls) == ["solve_question", "topic_check"]
    assert provider.max_active == 2  # asyncio.gather ile paralel çalışmalı


async def test_fixed_package_pass_v2_returns_pass():
    draft = _load_contract_draft("package_pass_v2.json")
    provider = _GateFakeProvider()

    report = await run_gate(draft, _math_outcome(), "MATH", provider=provider)
    assert report.verdict == "PASS"
    assert all(c.status == "PASS" for c in report.checks)


async def test_topic_check_fail_with_missing_evidence_becomes_unknown():
    draft = _load_contract_draft("package_pass_v2.json")
    provider = _GateFakeProvider(
        topic_response={
            "status": "FAIL",
            "evidence": "pakette hiç geçmeyen bir alıntı",
            "reason": "Yanlış konu.",
        }
    )
    report = await run_gate(draft, _math_outcome(), "MATH", provider=provider)
    by_id = {c.id: c for c in report.checks}
    assert by_id["OUTCOME"].status == "UNKNOWN"
    assert report.verdict == "REVIEW"


async def test_ai_unavailable_switches_to_rules_mode_and_never_passes():
    draft = _load_contract_draft("package_pass_v2.json")
    provider = _GateFakeProvider(fail_unavailable=True)

    report = await run_gate(draft, _math_outcome(), "MATH", provider=provider)
    assert report.mode == "RULES"
    assert report.verdict == "REVIEW"
    by_id = {c.id: c for c in report.checks}
    assert by_id["OUTCOME"].status == "UNKNOWN"
    assert by_id["ANSWER"].status == "UNKNOWN"
