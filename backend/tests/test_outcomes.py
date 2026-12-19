"""Kazanım seed dosyası (outcomes.json) için otomatik doğrulama testleri."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

OUTCOMES_PATH = (
    Path(__file__).resolve().parents[1] / "data" / "seed" / "outcomes.json"
)
OUTCOME_ID_PATTERN = re.compile(r"^(MAT|FB)\.6\.\d+\.\d+$")
ALLOWED_SOURCE_PREFIXES = (
    "https://tymm.meb.gov.tr",
    "https://mufredat.meb.gov.tr",
)
REQUIRED_FIELDS = {
    "id",
    "grade",
    "subject",
    "theme",
    "order",
    "text",
    "components",
    "keywords",
    "prerequisite_ids",
    "source_url",
    "source_page",
    "verified_by",
    "verified_on",
    "is_demo",
}


def load_outcomes() -> list[dict[str, Any]]:
    """outcomes.json dosyasını UTF-8 olarak yükler."""
    raw = OUTCOMES_PATH.read_text(encoding="utf-8")
    data = json.loads(raw)
    assert isinstance(data, list), "outcomes.json kök yapısı bir JSON dizisi olmalıdır."
    return data


def test_outcomes_json_is_valid_non_empty_list() -> None:
    outcomes = load_outcomes()
    assert len(outcomes) > 0, "outcomes.json boş olamaz."


def test_required_fields_present() -> None:
    outcomes = load_outcomes()
    for item in outcomes:
        assert isinstance(item, dict)
        missing = REQUIRED_FIELDS - set(item.keys())
        assert not missing, f"{item.get('id')} kaydında eksik alanlar: {sorted(missing)}"


def test_outcome_ids_match_meb_pattern_and_are_unique() -> None:
    outcomes = load_outcomes()
    seen: set[str] = set()
    for item in outcomes:
        outcome_id = item["id"]
        assert isinstance(outcome_id, str)
        assert OUTCOME_ID_PATTERN.match(outcome_id), (
            f"Geçersiz MEB kazanım kodu: {outcome_id}"
        )
        assert outcome_id not in seen, f"Tekrarlanan kazanım kodu: {outcome_id}"
        seen.add(outcome_id)


def test_text_and_components_are_non_empty() -> None:
    outcomes = load_outcomes()
    for item in outcomes:
        text = item["text"]
        components = item["components"]
        assert isinstance(text, str) and text.strip(), (
            f"{item['id']} için text alanı boş olamaz."
        )
        assert isinstance(components, list) and len(components) > 0, (
            f"{item['id']} için components alanı boş olmayan bir liste olmalıdır."
        )
        for comp in components:
            assert isinstance(comp, str) and comp.strip(), (
                f"{item['id']} içinde boş süreç bileşeni bulundu."
            )


def test_source_url_has_official_meb_prefix() -> None:
    outcomes = load_outcomes()
    for item in outcomes:
        source_url = item["source_url"]
        assert isinstance(source_url, str) and source_url.startswith(
            ALLOWED_SOURCE_PREFIXES
        ), f"{item['id']} için geçersiz source_url: {source_url}"
        assert isinstance(item["source_page"], int) and item["source_page"] > 0, (
            f"{item['id']} için source_page pozitif tam sayı olmalıdır."
        )


def test_verification_metadata_is_populated() -> None:
    outcomes = load_outcomes()
    for item in outcomes:
        verified_by = item["verified_by"]
        verified_on = item["verified_on"]
        assert isinstance(verified_by, str) and verified_by.strip(), (
            f"{item['id']} için verified_by boş olamaz."
        )
        assert isinstance(verified_on, str) and verified_on.strip(), (
            f"{item['id']} için verified_on boş olamaz."
        )


def test_prerequisite_ids_exist_in_outcomes() -> None:
    outcomes = load_outcomes()
    valid_ids = {item["id"] for item in outcomes}
    for item in outcomes:
        prereqs = item["prerequisite_ids"]
        assert isinstance(prereqs, list), (
            f"{item['id']} için prerequisite_ids bir liste olmalıdır."
        )
        for prereq_id in prereqs:
            assert prereq_id in valid_ids, (
                f"{item['id']} içinde listede bulunmayan önkoşul: {prereq_id}"
            )


def test_demo_outcome_mat_6_1_2_present_and_not_demo() -> None:
    outcomes = load_outcomes()
    by_id = {item["id"]: item for item in outcomes}
    assert "MAT.6.1.2" in by_id, "Çekirdek demo kazanımı MAT.6.1.2 listede bulunmalıdır."
    assert by_id["MAT.6.1.2"]["is_demo"] is False, (
        "MAT.6.1.2 için is_demo değeri false olmalıdır."
    )
