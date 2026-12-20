import argparse
import asyncio
import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from app import seed
from app.ai import AIProvider, get_provider
from app.config import get_settings
from app.db import init_db
from app.schemas.curriculum import Outcome
from app.schemas.package import MatchResult, PackageDraft
from app.services.matching import keyword_match, match_outcome
from app.services.quality.answer_check import solve_by_rule
from app.services.quality.base import CheckContext
from app.services.quality.gate import run_gate
from app.services.quality.readability import LanguageCheck
from app.services.quality.rules import AccessCheck, VisualCheck
from eval.stats import summarize_rate

EVAL_DIR = Path(__file__).resolve().parent
DATA_DIR = EVAL_DIR / "data"
DEFAULT_RESULTS_PATH = EVAL_DIR / "results.json"
CHECK_TYPES = ("ANSWER", "VISUAL", "ACCESS", "LANGUAGE", "OUTCOME")


def _load_jsonl(path: Path) -> list[dict[str, Any]]:
    if not path.is_file():
        return []
    rows: list[dict[str, Any]] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        stripped = line.strip()
        if stripped:
            rows.append(json.loads(stripped))
    return rows


def _to_draft(
    row: dict[str, Any],
    outcomes_by_id: dict[str, Outcome],
) -> tuple[PackageDraft, Outcome | None]:
    pkg_data = row["package"]
    outcome_id = pkg_data["match"]["outcome_id"]
    outcome = outcomes_by_id.get(outcome_id)
    subject = outcome.subject if outcome is not None else "MATH"
    grade = outcome.grade if outcome is not None else 6
    draft = PackageDraft(
        slot_id=str(row["id"]),
        date="2026-12-14",
        subject=subject,
        grade=grade,
        match=MatchResult(outcome_id=outcome_id, confidence="high"),
        reading_level="simple",
        summary=pkg_data["summary"],
        questions=pkg_data["questions"],
    )
    return draft, outcome


async def _run_rules_only_statuses(
    draft: PackageDraft,
    outcome: Outcome | None,
) -> dict[str, str]:
    ctx = CheckContext(subject=draft.subject, outcome=outcome)
    access_res, visual_res, lang_res = await asyncio.gather(
        AccessCheck().run(draft, ctx),
        VisualCheck().run(draft, ctx),
        LanguageCheck().run(draft, ctx),
    )

    answer_status = "PASS"
    for q in draft.questions:
        matched, rule_idx = solve_by_rule(q)
        if not matched or rule_idx is None:
            if answer_status == "PASS":
                answer_status = "UNKNOWN"
        elif rule_idx != q.answer_index:
            answer_status = "FAIL"

    return {
        "ACCESS": access_res.status,
        "VISUAL": visual_res.status,
        "LANGUAGE": lang_res.status,
        "ANSWER": answer_status,
        "OUTCOME": "UNKNOWN",
    }


def _has_final_gold(row: dict[str, Any]) -> bool:
    if "gold" not in row:
        return False
    if "gold_finalized" in row:
        return row["gold_finalized"] is True
    # Legacy drafts use null for a pending decision and a final non-match.
    return bool(row["gold"]) or bool(row.get("resolved_by"))


async def evaluate_set1(
    split: str,
    outcomes: list[Outcome],
    *,
    rules_only: bool = False,
    provider: AIProvider | None = None,
    data_dir: Path = DATA_DIR,
) -> dict[str, Any]:
    rows = [
        row
        for row in _load_jsonl(data_dir / "set1_notes.jsonl")
        if row.get("split") == split and _has_final_gold(row)
    ]
    if not rows:
        return {"available": False, "reason": "Etiketli Set 1 (T-24) verisi henüz yok."}

    baseline_correct = 0
    model_correct = 0
    active_provider = None if rules_only else (provider or get_provider())

    for row in rows:
        note_text = str(row.get("text") or row.get("note_text") or "")
        grade = int(row.get("grade", 6))
        subject = row["subject"]
        gold = row["gold"]

        base_res = keyword_match(note_text, outcomes, grade=grade, subject=subject)
        if base_res.outcome_id == gold:
            baseline_correct += 1

        if active_provider is not None:
            ai_res = await match_outcome(
                note_text, grade, subject, outcomes, provider=active_provider
            )
            if ai_res.outcome_id == gold:
                model_correct += 1

    baseline_summary = summarize_rate(
        baseline_correct, len(rows), count_key="correct", rate_key="accuracy"
    )
    if active_provider is None:
        return {"available": True, "mode": "RULES", "baseline": baseline_summary}

    main_summary = summarize_rate(
        model_correct, len(rows), count_key="correct", rate_key="accuracy"
    )
    return {"available": True, **main_summary, "baseline": baseline_summary}


async def _score_set2_pass(
    clean_rows: list[dict[str, Any]],
    broken_rows: list[dict[str, Any]],
    outcomes_by_id: dict[str, Outcome],
    *,
    use_ai: bool,
    provider: AIProvider | None,
) -> dict[str, Any]:
    totals = {kind: 0 for kind in CHECK_TYPES}
    caught = {kind: 0 for kind in CHECK_TYPES}

    for row in broken_rows:
        kind = str(row["error_type"])
        if kind not in totals:
            continue
        draft, outcome = _to_draft(row, outcomes_by_id)
        if use_ai:
            report = await run_gate(draft, outcome, draft.subject, provider=provider)
            statuses = {check.id: check.status for check in report.checks}
        else:
            statuses = await _run_rules_only_statuses(draft, outcome)
        totals[kind] += 1
        if statuses.get(kind) == "FAIL":
            caught[kind] += 1

    flagged = 0
    for row in clean_rows:
        draft, outcome = _to_draft(row, outcomes_by_id)
        if use_ai:
            report = await run_gate(draft, outcome, draft.subject, provider=provider)
            statuses = {check.id: check.status for check in report.checks}
        else:
            statuses = await _run_rules_only_statuses(draft, outcome)
        if any(status == "FAIL" for status in statuses.values()):
            flagged += 1

    per_type = {
        kind: summarize_rate(caught[kind], totals[kind], count_key="caught", rate_key="rate")
        for kind in CHECK_TYPES
    }
    false_alarm = summarize_rate(flagged, len(clean_rows), count_key="flagged", rate_key="rate")
    return {"per_type": per_type, "false_alarm": false_alarm}


async def evaluate_set2(
    split: str,
    outcomes: list[Outcome],
    *,
    rules_only: bool = False,
    provider: AIProvider | None = None,
    data_dir: Path = DATA_DIR,
) -> dict[str, Any]:
    outcomes_by_id = {outcome.id: outcome for outcome in outcomes}
    clean_rows = [r for r in _load_jsonl(data_dir / "set2_clean.jsonl") if r.get("split") == split]
    broken_rows = [
        r for r in _load_jsonl(data_dir / "set2_broken.jsonl") if r.get("split") == split
    ]

    rules_result = await _score_set2_pass(
        clean_rows, broken_rows, outcomes_by_id, use_ai=False, provider=None
    )
    if rules_only:
        return rules_result

    active_provider = provider or get_provider()
    ai_result = await _score_set2_pass(
        clean_rows, broken_rows, outcomes_by_id, use_ai=True, provider=active_provider
    )
    return {**ai_result, "rules_only": rules_result}


async def run_evaluation(
    *,
    split: str = "test",
    rules_only: bool = False,
    output_path: Path | None = DEFAULT_RESULTS_PATH,
    provider: AIProvider | None = None,
    data_dir: Path = DATA_DIR,
) -> dict[str, Any]:
    init_db()
    outcomes = seed.load_outcomes()
    mode = "RULES" if rules_only else get_settings().mode

    set1 = await evaluate_set1(
        split, outcomes, rules_only=rules_only, provider=provider, data_dir=data_dir
    )
    set2 = await evaluate_set2(
        split, outcomes, rules_only=rules_only, provider=provider, data_dir=data_dir
    )
    results: dict[str, Any] = {
        "generated_at": datetime.now(UTC).isoformat(),
        "mode": mode,
        "split": split,
        "set1": set1,
        "set2": set2,
        "not_measured": ["Öğrenme kazancı"],
    }
    if output_path is not None:
        output_path.parent.mkdir(parents=True, exist_ok=True)
        output_path.write_text(
            json.dumps(results, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    return results


def main() -> None:
    parser = argparse.ArgumentParser(description="Yetiş ölçüm koşucusu (T-26)")
    parser.add_argument("--split", default="test", choices=("dev", "test"))
    parser.add_argument("--rules-only", action="store_true")
    parser.add_argument("--output", type=Path, default=DEFAULT_RESULTS_PATH)
    args = parser.parse_args()

    results = asyncio.run(
        run_evaluation(
            split=args.split,
            rules_only=args.rules_only,
            output_path=args.output,
        )
    )
    print(f"OK mode={results['mode']} split={results['split']} output={args.output}")


if __name__ == "__main__":
    main()
