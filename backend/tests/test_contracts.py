import json
from pathlib import Path

import pytest
from pydantic import BaseModel

from app.schemas import DashboardResponse, Package

CONTRACTS_DIR = Path(__file__).resolve().parents[2] / "docs" / "contracts"


@pytest.mark.parametrize(
    ("filename", "model"),
    [
        ("package_review_v1.json", Package),
        ("package_pass_v2.json", Package),
        ("package_approved.json", Package),
        ("package_reject.json", Package),
        ("dashboard_2026-12-15.json", DashboardResponse),
    ],
)
def test_contract_matches_response_model(filename: str, model: type[BaseModel]) -> None:
    source = (CONTRACTS_DIR / filename).read_text(encoding="utf-8")
    response = model.model_validate_json(source)

    assert response.model_dump(mode="json", exclude_unset=True) == json.loads(source)
