from __future__ import annotations

import json
import re
from pathlib import Path

from app.schemas.package import MatchResult, Package, Question

FIXTURES_DIR = Path(__file__).resolve().parents[1] / "data" / "fixtures"
MANIFEST_PATH = FIXTURES_DIR / "manifest.json"

FORBIDDEN_ACCESS_PATTERNS = [
    r"\binternetten\b",
    r"\baraştırın\b",
    r"\bvideoyu izle\b",
    r"\bsatın al\b",
    r"\byazdırın\b",
    r"\bevde deneyin\b",
    r"\bprize\b",
    r"\bpil açın\b",
    r"\bkabloyu kes",
]

FORBIDDEN_VISUAL_PATTERNS = [
    r"\bşekildeki\b",
    r"\bgrafikteki\b",
    r"\bresimdeki\b",
    r"\bkırmızıyla\b",
    r"\bmaviyle\b",
    r"\bboyalı\b",
]


def _load_json(path: Path) -> dict | list:
    return json.loads(path.read_text(encoding="utf-8"))


def _split_sentences(text: str) -> list[str]:
    parts = [p.strip() for p in re.split(r"[.!?]+", text) if p.strip()]
    return parts


def _assert_clean_text(text: str, context: str) -> None:
    lowered = text.lower()
    for pattern in FORBIDDEN_ACCESS_PATTERNS:
        assert re.search(pattern, lowered) is None, f"{context}: ACCESS ihlali ({pattern})"
    for pattern in FORBIDDEN_VISUAL_PATTERNS:
        assert re.search(pattern, lowered) is None, f"{context}: VISUAL ihlali ({pattern})"
    # E-posta / olası kişisel veri / API anahtarı kalıpları bulunmamalı.
    assert "@" not in text, f"{context}: '@' karakteri bulundu (olası e-posta/kişisel veri)"
    assert "AIza" not in text and "sk-" not in text, f"{context}: olası API anahtarı bulundu"


def test_manifest_exists_and_references_valid_files() -> None:
    assert MANIFEST_PATH.is_file(), "manifest.json bulunamadı"
    manifest = _load_json(MANIFEST_PATH)
    assert isinstance(manifest, dict)
    records = manifest.get("records")
    packages = manifest.get("packages")
    assert isinstance(records, list) and len(records) >= 12
    assert isinstance(packages, list) and len(packages) >= 6

    for entry in records:
        rel_path = FIXTURES_DIR / entry["file"]
        assert rel_path.is_file(), f"Eksik fixture dosyası: {entry['file']}"
        assert entry["task"] in {"match_outcome", "generate_package", "topic_check", "solve_question"}
        assert entry["source_url"].startswith("https://tymm.meb.gov.tr/")

    for entry in packages:
        rel_path = FIXTURES_DIR / entry["file"]
        assert rel_path.is_file(), f"Eksik paket dosyası: {entry['file']}"


def test_match_outcome_records_match_schema_and_evidence() -> None:
    manifest = _load_json(MANIFEST_PATH)
    for entry in manifest["records"]:
        if entry["task"] != "match_outcome":
            continue
        data = _load_json(FIXTURES_DIR / entry["file"])
        result = MatchResult.model_validate(data)
        assert result.outcome_id == entry["outcome_id"]
        assert result.evidence_quote is not None
        assert result.evidence_quote in entry["note_text"], (
            f"{entry['file']}: evidence_quote öğretmen notunda aynen geçmeli"
        )


def test_generate_package_records_meet_quality_rules() -> None:
    manifest = _load_json(MANIFEST_PATH)
    for entry in manifest["records"]:
        if entry["task"] != "generate_package":
            continue
        data = _load_json(FIXTURES_DIR / entry["file"])
        summary = data["summary"]
        questions = [Question.model_validate(q) for q in data["questions"]]

        assert len(questions) == 3
        _assert_clean_text(summary, f"{entry['file']} summary")

        words = summary.split()
        sentences = _split_sentences(summary)
        assert len(words) <= 180, f"{entry['file']}: özet 180 kelimeden uzun ({len(words)})"
        avg_words = sum(len(s.split()) for s in sentences) / len(sentences)
        max_words = max(len(s.split()) for s in sentences)
        assert avg_words <= 14, f"{entry['file']}: ortalama cümle uzunluğu > 14 ({avg_words:.1f})"
        assert max_words <= 25, f"{entry['file']}: en uzun cümle > 25 ({max_words})"

        for q in questions:
            assert len(set(q.choices)) == 4, f"{entry['file']} {q.id}: seçenekler birbirinden farklı olmalı"
            _assert_clean_text(q.text, f"{entry['file']} {q.id} text")
            _assert_clean_text(q.hint, f"{entry['file']} {q.id} hint")
            for choice in q.choices:
                _assert_clean_text(choice, f"{entry['file']} {q.id} choice")


def test_topic_check_and_solve_question_records_are_valid() -> None:
    manifest = _load_json(MANIFEST_PATH)
    packages_by_outcome = {
        p["outcome_id"]: _load_json(FIXTURES_DIR / p["file"]) for p in manifest["packages"]
    }

    for entry in manifest["records"]:
        data = _load_json(FIXTURES_DIR / entry["file"])
        if entry["task"] == "topic_check":
            assert data["status"] in {"PASS", "FAIL", "UNKNOWN"}
            assert isinstance(data["evidence"], str)
            assert isinstance(data["reason"], str) and data["reason"].strip()
        elif entry["task"] == "solve_question":
            assert isinstance(data["answer_index"], int) and 0 <= data["answer_index"] <= 3
            assert isinstance(data["reason"], str) and data["reason"].strip()
            pkg = packages_by_outcome[entry["outcome_id"]]
            question = next(q for q in pkg["questions"] if q["id"] == entry["question_id"])
            assert data["answer_index"] == question["answer_index"], (
                f"{entry['file']}: bağımsız çözüm cevap anahtarıyla uyuşmuyor"
            )


def test_full_demo_packages_validate_against_schema() -> None:
    manifest = _load_json(MANIFEST_PATH)
    for entry in manifest["packages"]:
        data = _load_json(FIXTURES_DIR / entry["file"])
        pkg = Package.model_validate(data)
        assert pkg.status == "approved"
        assert pkg.quality is not None
        assert pkg.quality.verdict == "PASS"
        assert pkg.quality.mode == "DEMO"
        assert len(pkg.quality.checks) == 5
        assert all(c.status == "PASS" for c in pkg.quality.checks)
        assert pkg.match.outcome_id == entry["outcome_id"]
