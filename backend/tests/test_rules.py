import json
from pathlib import Path

import pytest

from app.schemas.package import MatchResult, Package, PackageDraft, Question
from app.seed import SEED_DIR
from app.services.quality import AccessCheck, CheckContext, VisualCheck

REPO_ROOT = Path(__file__).resolve().parents[2]
RULE_TEST_SENTENCES = json.loads(
    (SEED_DIR / "rule_test_sentences.json").read_text(encoding="utf-8")
)


def _draft_with_text(
    summary: str,
    *,
    subject: str = "MATH",
    question_text: str = "Hangisi doğrudur?",
    hint: str = "Rakamları kontrol et.",
    steps: list[str] | None = None,
) -> PackageDraft:
    step_list = steps or ["Önce sayıyı incele.", "Sonucu işaretle."]
    return PackageDraft(
        slot_id="MON-2-6A",
        date="2026-12-14",
        subject=subject,
        grade=6,
        match=MatchResult(outcome_id="MAT.6.1.2", confidence="high"),
        reading_level="simple",
        summary=summary,
        questions=[
            Question(
                id="Q1",
                text=question_text,
                choices=["10", "20", "30", "40"],
                answer_index=0,
                hint=hint,
                steps=step_list,
            ),
            Question(
                id="Q2",
                text="Soru iki?",
                choices=["1", "2", "3", "4"],
                answer_index=1,
                hint="Tekrar düşün.",
                steps=["Doğru seçeneği bul."],
            ),
            Question(
                id="Q3",
                text="Soru üç?",
                choices=["5", "6", "7", "8"],
                answer_index=2,
                hint="Sayıları karşılaştır.",
                steps=["Sonucu yaz."],
            ),
        ],
    )


@pytest.mark.parametrize(
    "case",
    RULE_TEST_SENTENCES,
    ids=[case["id"] for case in RULE_TEST_SENTENCES],
)
async def test_rule_test_sentences(case: dict):
    draft = _draft_with_text(case["text"], subject=case["subject"])
    ctx = CheckContext(subject=case["subject"])
    checker = AccessCheck() if case["check"] == "ACCESS" else VisualCheck()

    result = await checker.run(draft, ctx)
    assert result.status == case["expected"], (
        f"{case['id']} ({case['check']}/{case['subject']}): "
        f"{case['text']} -> {result.status}, bulgular: {result.findings}"
    )
    if case["expected"] == "FAIL":
        assert result.findings
        for finding in result.findings:
            assert finding.evidence in case["text"]


async def test_demo_package_visual_evidence_exact():
    raw = json.loads((REPO_ROOT / "docs/contracts/package_review_v1.json").read_text("utf-8"))
    pkg = Package.model_validate(raw)
    draft = PackageDraft.model_validate(pkg.model_dump())

    result = await VisualCheck().run(draft, CheckContext(subject=draft.subject))
    assert result.status == "FAIL"
    assert result.findings[0].evidence == "kırmızıyla gösterilen rakamları"


async def test_access_past_tense_and_science_only_rules():
    checker = AccessCheck()

    past = _draft_with_text("Ali kalem satın aldı.", subject="MATH")
    assert (await checker.run(past, CheckContext(subject="MATH"))).status == "PASS"

    sci_home = _draft_with_text("Bu deneyi evde deneyin.", subject="SCI")
    sci_res = await checker.run(sci_home, CheckContext(subject="SCI"))
    assert sci_res.status == "FAIL"
    assert sci_res.findings[0].evidence == "evde deneyin"

    math_home = _draft_with_text("Bu deneyi evde deneyin.", subject="MATH")
    assert (await checker.run(math_home, CheckContext(subject="MATH"))).status == "PASS"


async def test_rules_scan_question_hint_and_steps():
    checker = AccessCheck()
    draft = _draft_with_text(
        "Kısa ve sade bir özet.",
        question_text="Bunun için videoyu izleyin.",
        hint="Önce internette ara.",
        steps=["Sonucu yazdırın."],
    )
    result = await checker.run(draft, CheckContext(subject="MATH"))
    assert result.status == "FAIL"
    evidences = {f.evidence for f in result.findings}
    assert "videoyu izleyin" in evidences
    assert "internette ara" in evidences
    assert "yazdırın" in evidences
