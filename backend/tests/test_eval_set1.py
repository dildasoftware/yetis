"""Ölçüm Seti 1 (set1_notes.jsonl) için otomatik doğrulama testleri."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

BACKEND_DIR = Path(__file__).resolve().parents[1]
SET1_PATH = BACKEND_DIR / "eval" / "data" / "set1_notes.jsonl"
OUTCOMES_PATH = BACKEND_DIR / "data" / "seed" / "outcomes.json"

EXPECTED_COUNT = 50
EXPECTED_DEV_COUNT = 15
EXPECTED_TEST_COUNT = 35
EXPECTED_OUTCOME_COUNT = 13
MIN_UNMATCHED_COUNT = 5
MIN_NOTE_LENGTH = 5
MAX_NOTE_LENGTH = 280

EXPECTED_FIELDS = {
    "id",
    "grade",
    "subject",
    "note_text",
    "style",
    "label_sumeyye",
    "label_batuhan",
    "gold",
    "resolved_by",
    "split",
}
VALID_SUBJECTS = {"MATH", "SCI"}
VALID_STYLES = {"short", "long", "casual", "typo"}
VALID_SPLITS = {"dev", "test"}


def load_set1_rows() -> list[dict[str, Any]]:
    """set1_notes.jsonl satırlarını UTF-8 JSON nesneleri olarak yükler."""
    lines = SET1_PATH.read_text(encoding="utf-8").splitlines()
    rows: list[dict[str, Any]] = []
    for index, line in enumerate(lines, start=1):
        row = json.loads(line)
        assert isinstance(row, dict), f"Satır {index} bir JSON nesnesi olmalıdır."
        rows.append(row)
    return rows


def load_outcomes_by_id() -> dict[str, dict[str, Any]]:
    """outcomes.json içindeki kazanımları kimliğe göre dizinler."""
    data = json.loads(OUTCOMES_PATH.read_text(encoding="utf-8"))
    assert isinstance(data, list), "outcomes.json bir JSON dizisi olmalıdır."
    return {item["id"]: item for item in data}


def _assert_valid_outcome_label(
    row: dict[str, Any],
    field: str,
    outcomes_by_id: dict[str, dict[str, Any]],
) -> None:
    note_id = row["id"]
    value = row[field]
    if value is None:
        return
    assert isinstance(value, str), f"{note_id}: {field} metin veya null olmalıdır."
    assert value in outcomes_by_id, f"{note_id}: geçersiz {field} kodu: {value}"
    outcome = outcomes_by_id[value]
    assert outcome["subject"] == row["subject"], f"{note_id}: {field} dersi uyuşmuyor."
    assert outcome["grade"] == row["grade"], f"{note_id}: {field} sınıfı uyuşmuyor."


def test_set1_has_fifty_sequential_rows() -> None:
    rows = load_set1_rows()
    assert len(rows) == EXPECTED_COUNT
    expected_ids = [f"N{index:03d}" for index in range(1, EXPECTED_COUNT + 1)]
    actual_ids = [row.get("id") for row in rows]
    assert actual_ids == expected_ids


def test_set1_rows_have_expected_fields() -> None:
    for row in load_set1_rows():
        note_id = row.get("id")
        assert set(row) - {"gold_finalized"} == EXPECTED_FIELDS, f"{note_id}: alan kümesi hatalı."
        if "gold_finalized" in row:
            assert isinstance(row["gold_finalized"], bool), f"{note_id}: karar durumu geçersiz."


def test_set1_grade_subject_style_and_split_values() -> None:
    for row in load_set1_rows():
        note_id = row["id"]
        grade = row["grade"]
        assert isinstance(grade, int) and grade == 6, f"{note_id}: grade 6 olmalı."
        assert row["subject"] in VALID_SUBJECTS, f"{note_id}: geçersiz subject."
        assert row["style"] in VALID_STYLES, f"{note_id}: geçersiz style."
        assert row["split"] in VALID_SPLITS, f"{note_id}: geçersiz split."


def test_set1_split_counts_are_fifteen_dev_and_thirty_five_test() -> None:
    rows = load_set1_rows()
    dev_count = sum(row["split"] == "dev" for row in rows)
    test_count = sum(row["split"] == "test" for row in rows)
    assert dev_count == EXPECTED_DEV_COUNT
    assert test_count == EXPECTED_TEST_COUNT


def test_set1_note_text_length_bounds() -> None:
    for row in load_set1_rows():
        note_id = row["id"]
        text = row["note_text"]
        assert isinstance(text, str), f"{note_id}: note_text metin olmalıdır."
        assert text == text.strip(), f"{note_id}: note_text başında/sonunda boşluk olmamalı."
        assert MIN_NOTE_LENGTH <= len(text) <= MAX_NOTE_LENGTH, f"{note_id}: uzunluk hatalı."


def test_set1_batuhan_labels_match_outcomes_and_subject() -> None:
    outcomes_by_id = load_outcomes_by_id()
    for row in load_set1_rows():
        _assert_valid_outcome_label(row, "label_batuhan", outcomes_by_id)


def test_set1_has_at_least_five_unmatched_notes() -> None:
    rows = load_set1_rows()
    unmatched_count = sum(row["label_batuhan"] is None for row in rows)
    assert unmatched_count >= MIN_UNMATCHED_COUNT


def test_set1_batuhan_labels_cover_all_thirteen_outcomes() -> None:
    outcomes_by_id = load_outcomes_by_id()
    expected_ids = set(outcomes_by_id)
    assert len(expected_ids) == EXPECTED_OUTCOME_COUNT
    covered_ids = {row["label_batuhan"] for row in load_set1_rows()} - {None}
    assert covered_ids == expected_ids


def test_set1_optional_sumeyye_gold_and_resolved_by_consistency() -> None:
    outcomes_by_id = load_outcomes_by_id()
    for row in load_set1_rows():
        note_id = row["id"]
        _assert_valid_outcome_label(row, "label_sumeyye", outcomes_by_id)
        _assert_valid_outcome_label(row, "gold", outcomes_by_id)
        resolved_by = row["resolved_by"]
        if resolved_by is not None:
            is_valid = isinstance(resolved_by, str) and bool(resolved_by.strip())
            assert is_valid, f"{note_id}: resolved_by boş metin olamaz."
