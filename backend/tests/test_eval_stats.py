import json
from typing import TypeVar

from pydantic import BaseModel

from app.routers import eval as eval_router
from eval.run_eval import evaluate_set1, run_evaluation
from eval.stats import rule_of_three_note, wilson_ci95

T = TypeVar("T", bound=BaseModel)


class _FakeEvalProvider:
    async def complete_json(
        self,
        task: str,
        prompt_name: str,
        variables: dict[str, str],
        schema: type[T],
    ) -> T:
        del task, prompt_name, variables
        return schema.model_validate(
            {
                "outcome_id": "MAT.6.1.2",
                "confidence": "high",
                "evidence_quote": "3 ile bölünebilme",
            }
        )


def test_wilson_ci95_known_values_and_rule_of_three():
    assert wilson_ci95(0, 0) == (0.0, 0.0)
    assert wilson_ci95(8, 10) == (0.4902, 0.9433)
    assert wilson_ci95(20, 20)[1] == 1.0
    assert 0.83 < wilson_ci95(20, 20)[0] < 0.84
    assert wilson_ci95(0, 20)[0] == 0.0
    assert 0.16 < wilson_ci95(0, 20)[1] < 0.17

    assert "3/20" in (rule_of_three_note(20, 20) or "")
    assert "3/20" in (rule_of_three_note(0, 20) or "")
    assert rule_of_three_note(15, 20) is None


def test_eval_summary_empty_and_loaded(client, monkeypatch, tmp_path):
    missing = tmp_path / "missing.json"
    monkeypatch.setattr(eval_router, "RESULTS_PATH", missing)
    empty_res = client.get("/api/v1/eval/summary")
    assert empty_res.status_code == 200
    assert empty_res.json() == {"available": False}

    payload = {"generated_at": "2026-12-19T00:00:00+00:00", "mode": "RULES", "split": "test"}
    results_file = tmp_path / "results.json"
    results_file.write_text(json.dumps(payload), encoding="utf-8")
    monkeypatch.setattr(eval_router, "RESULTS_PATH", results_file)

    loaded_res = client.get("/api/v1/eval/summary")
    assert loaded_res.status_code == 200
    assert loaded_res.json() == payload


async def test_run_evaluation_rules_only_on_real_set2(tmp_path):
    output = tmp_path / "results.json"
    results = await run_evaluation(split="test", rules_only=True, output_path=output)

    assert output.is_file()
    assert results["mode"] == "RULES"
    assert results["split"] == "test"
    assert results["not_measured"] == ["Öğrenme kazancı"]
    assert results["set1"]["available"] is False

    per_type = results["set2"]["per_type"]
    for kind in ("ACCESS", "VISUAL", "LANGUAGE"):
        assert per_type[kind]["n"] == 14
        assert per_type[kind]["caught"] == 14
        assert per_type[kind]["rate"] == 1.0
    assert results["set2"]["false_alarm"]["n"] == 14
    assert results["set2"]["false_alarm"]["flagged"] == 0


async def test_evaluate_set1_with_fake_provider(tmp_path):
    from app import seed

    line = {
        "id": "N001",
        "split": "test",
        "subject": "MATH",
        "grade": 6,
        "text": "Bugün 3 ile bölünebilme işledik.",
        "gold": "MAT.6.1.2",
    }
    (tmp_path / "set1_notes.jsonl").write_text(json.dumps(line), encoding="utf-8")

    summary = await evaluate_set1(
        "test",
        seed.load_outcomes(),
        rules_only=False,
        provider=_FakeEvalProvider(),
        data_dir=tmp_path,
    )
    assert summary["available"] is True
    assert summary["n"] == 1
    assert summary["correct"] == 1
    assert summary["accuracy"] == 1.0
    assert "baseline" in summary


async def test_evaluate_set1_counts_final_nonmatches_and_skips_pending(tmp_path):
    from app import seed

    row = {"split": "test", "subject": "MATH", "grade": 6, "text": "Şiir okuduk."}
    decisions = [
        {"gold": None, "resolved_by": None, "gold_finalized": True},
        {"gold": None, "resolved_by": "reviewer", "text": "3 ile bölünebilme"},
        {"gold": None, "resolved_by": None},
        {"gold": None, "gold_finalized": False},
        {"gold_finalized": True},
        {"gold": None, "gold_finalized": True, "split": "dev"},
    ]
    path = tmp_path / "set1_notes.jsonl"
    path.write_text(
        "\n".join(json.dumps(row | decision) for decision in decisions), encoding="utf-8"
    )

    summary = await evaluate_set1(
        "test", seed.load_outcomes(), provider=_FakeEvalProvider(), data_dir=tmp_path
    )
    for result in (summary, summary["baseline"]):
        assert result["n"] == 2
        assert result["correct"] == 1
        assert result["accuracy"] == 0.5
