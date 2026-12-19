"""Kazanım seed dosyası (outcomes.json) için otomatik doğrulama testleri."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

OUTCOMES_PATH = Path(__file__).resolve().parents[1] / "data" / "seed" / "outcomes.json"
OUTCOME_ID_PATTERN = re.compile(r"^(MAT|FB)\.6\.\d+\.\d+$")
ALLOWED_SOURCE_PREFIXES = ("https://tymm.meb.gov.tr", "https://mufredat.meb.gov.tr")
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
        oid = item["id"]
        assert isinstance(oid, str)
        assert OUTCOME_ID_PATTERN.match(oid), f"Geçersiz MEB kazanım kodu: {oid}"
        assert oid not in seen, f"Tekrarlanan kazanım kodu: {oid}"
        seen.add(oid)


def test_text_and_components_are_non_empty() -> None:
    outcomes = load_outcomes()
    for item in outcomes:
        oid = item["id"]
        text = item["text"]
        components = item["components"]
        assert isinstance(text, str) and text.strip(), f"{oid}: text boş olamaz."
        assert isinstance(components, list) and components, f"{oid}: components boş olamaz."
        for comp in components:
            assert isinstance(comp, str) and comp.strip(), f"{oid}: boş süreç bileşeni."


def test_source_url_has_official_meb_prefix() -> None:
    outcomes = load_outcomes()
    for item in outcomes:
        oid = item["id"]
        source_url = item["source_url"]
        ok = isinstance(source_url, str) and source_url.startswith(ALLOWED_SOURCE_PREFIXES)
        assert ok, f"{oid}: geçersiz source_url: {source_url}"
        page = item["source_page"]
        assert isinstance(page, int) and page > 0, f"{oid}: source_page pozitif olmalı."


def test_verification_metadata_is_populated() -> None:
    outcomes = load_outcomes()
    for item in outcomes:
        oid = item["id"]
        verified_by = item["verified_by"]
        verified_on = item["verified_on"]
        assert isinstance(verified_by, str) and verified_by.strip(), f"{oid}: verified_by boş."
        assert isinstance(verified_on, str) and verified_on.strip(), f"{oid}: verified_on boş."


def test_prerequisite_ids_exist_in_outcomes() -> None:
    outcomes = load_outcomes()
    valid_ids = {item["id"] for item in outcomes}
    for item in outcomes:
        oid = item["id"]
        prereqs = item["prerequisite_ids"]
        assert isinstance(prereqs, list), f"{oid}: prerequisite_ids liste olmalı."
        for prereq_id in prereqs:
            assert prereq_id in valid_ids, f"{oid}: geçersiz önkoşul: {prereq_id}"


def test_demo_outcome_mat_6_1_2_present_and_not_demo() -> None:
    outcomes = load_outcomes()
    by_id = {item["id"]: item for item in outcomes}
    assert "MAT.6.1.2" in by_id, "MAT.6.1.2 listede bulunmalıdır."
    assert by_id["MAT.6.1.2"]["is_demo"] is False, "MAT.6.1.2 is_demo false olmalı."


def test_demo_outcome_fb_6_6_1_present_and_not_demo() -> None:
    outcomes = load_outcomes()
    by_id = {item["id"]: item for item in outcomes}
    assert "FB.6.6.1" in by_id, "FB.6.6.1 listede bulunmalıdır."
    assert by_id["FB.6.6.1"]["is_demo"] is False, "FB.6.6.1 is_demo false olmalı."
