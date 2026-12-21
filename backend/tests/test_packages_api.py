import json
import secrets
from contextlib import closing
from pathlib import Path
from typing import TypeVar

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel, SecretStr

from app.db import get_conn
from app.main import create_app
from app.routers.packages import get_ai_provider
from app.services.school_auth import provision_member
from tests.school_client import teacher_client

T = TypeVar("T", bound=BaseModel)
REPO_ROOT = Path(__file__).resolve().parents[2]


def _load_contract(name: str) -> dict:
    return json.loads((REPO_ROOT / "docs/contracts" / name).read_text(encoding="utf-8"))


class _FakeFlowProvider:
    def __init__(
        self,
        *,
        match_payload: dict | None = None,
        generated_payload: dict | None = None,
        topic_payload: dict | None = None,
        solve_payload: dict | None = None,
    ) -> None:
        self.match_payload = match_payload or {
            "outcome_id": "MAT.6.1.2",
            "confidence": "high",
            "evidence_quote": "3 ile bölünebilme",
        }
        v1 = _load_contract("package_review_v1.json")
        self.generated_payload = generated_payload or {
            "summary": v1["summary"],
            "questions": v1["questions"],
        }
        self.topic_payload = topic_payload or {
            "status": "PASS",
            "evidence": "",
            "reason": "Uyumlu.",
        }
        self.solve_payload = solve_payload or {
            "answer_index": 2,
            "reason": "126 sayısı 3 ile tam bölünür.",
        }
        self.calls: list[str] = []

    async def complete_json(
        self,
        task: str,
        prompt_name: str,
        variables: dict[str, str],
        schema: type[T],
    ) -> T:
        del prompt_name, variables
        self.calls.append(task)
        if task == "match_outcome":
            return schema.model_validate(self.match_payload)
        if task == "generate_package":
            return schema.model_validate(self.generated_payload)
        if task == "topic_check":
            return schema.model_validate(self.topic_payload)
        return schema.model_validate(self.solve_payload)


def _client_with(provider: _FakeFlowProvider) -> TestClient:
    app = create_app()
    app.dependency_overrides[get_ai_provider] = lambda: provider
    return teacher_client(app)


def test_generate_reuse_regenerate_and_missed_ref():
    fake = _FakeFlowProvider()
    with _client_with(fake) as client:
        gen_res = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
        )
        assert gen_res.status_code == 200
        pkg = gen_res.json()
        assert pkg["id"] == "PKG-2026-12-14-MON-2-6A"
        assert pkg["status"] == "review"
        assert pkg["version"] == 1
        assert pkg["quality"]["verdict"] == "REJECT"
        assert len(pkg["content_link_ids"]) <= 2

        missed = client.get("/api/v1/missed", params={"class_id": "6A", "date": "2026-12-14"})
        assert missed.json()["slots"][0]["package"] == {
            "id": pkg["id"],
            "status": "review",
            "verdict": "REJECT",
        }

        calls_after_first = len(fake.calls)
        again = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
        )
        assert again.status_code == 200
        assert again.json()["id"] == pkg["id"]
        assert len(fake.calls) == calls_after_first

        regen = client.post(
            "/api/v1/packages/generate?regenerate=true",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
        )
        assert regen.status_code == 200
        assert regen.json()["version"] == 2
        assert len(fake.calls) > calls_after_first


def test_update_and_approve_flow_with_conflict_rules():
    fake = _FakeFlowProvider()
    v2 = _load_contract("package_pass_v2.json")

    with _client_with(fake) as client:
        created = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
        ).json()
        pkg_id = created["id"]

        # Hatalı anahtar uyarı kabul edilse bile yayına çıkamaz.
        unack = client.post(
            f"/api/v1/packages/{pkg_id}/approve", json={"acknowledged_warnings": False}
        )
        assert unack.status_code == 409
        assert unack.json()["error"]["code"] == "CONFLICT"
        assert (
            client.post(
                f"/api/v1/packages/{pkg_id}/approve", json={"acknowledged_warnings": True}
            ).status_code
            == 409
        )

        # Tam Package gövdesiyle PUT yalnız summary ve questions alanlarını günceller
        payload = {**created, "summary": v2["summary"], "questions": v2["questions"]}
        updated = client.put(f"/api/v1/packages/{pkg_id}", json=payload)
        assert updated.status_code == 200
        up_json = updated.json()
        assert up_json["version"] == 2
        assert up_json["quality"]["verdict"] == "PASS"

        # PASS paket acknowledged_warnings=false ile onaylanır
        approved = client.post(
            f"/api/v1/packages/{pkg_id}/approve",
            json={"acknowledged_warnings": False},
        )
        assert approved.status_code == 200
        assert approved.json()["status"] == "approved"

        # Onaylı paket düzenlenemez (409)
        edit_after = client.put(f"/api/v1/packages/{pkg_id}", json=payload)
        assert edit_after.status_code == 409
        assert edit_after.json()["error"]["code"] == "CONFLICT"


def test_review_approve_with_ack_succeeds():
    draft = _load_contract("package_review_v1.json")
    draft["questions"][0]["answer_index"] = 1  # Yalnızca görsel uyarı kalsın.
    fake = _FakeFlowProvider(generated_payload=draft)
    with _client_with(fake) as client:
        pkg_id = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
        ).json()["id"]

        approved = client.post(
            f"/api/v1/packages/{pkg_id}/approve",
            json={"acknowledged_warnings": True},
        )
        assert approved.status_code == 200
        assert approved.json()["status"] == "approved"


def test_ambiguous_choice_blocks_delivery_until_edited_rechecked_and_approved():
    with (
        _client_with(_FakeFlowProvider()) as teacher,
        TestClient(teacher.app, base_url="https://school.test") as student,
    ):
        sid = "S6A-01"
        pin = secrets.token_urlsafe()
        provision_member("student", sid, SecretStr(pin))
        student.post(
            "/api/v1/auth/login", json={"role": "student", "student_id": sid, "pin": pin}
        ).raise_for_status()
        cards = f"/api/v1/students/{sid}/packages"
        lesson = {"slot_id": "MON-2-6A", "date": "2026-12-14"}
        created = teacher.post("/api/v1/packages/generate", json=lesson).json()
        url = "/api/v1/packages/" + created["id"]
        edit = _load_contract("package_pass_v2.json")
        edit["questions"][0].update(
            text="Aşağıdaki sayılardan hangisi 3 ile tam bölünebilir?",
            choices=["231", "342", "122", "124"],
            answer_index=1,
        )
        ambiguous = teacher.put(url, json=edit).json()
        assert ambiguous["quality"]["verdict"] == "REJECT"
        check = next(c for c in ambiguous["quality"]["checks"] if c["id"] == "ANSWER")
        assert check["status"] == "FAIL"
        # Persist exactly the legacy report shape where ambiguity counted as UNKNOWN.
        ambiguous["quality"]["verdict"] = "REVIEW"
        check["status"] = "UNKNOWN"
        with closing(get_conn()) as db, db:
            db.execute(
                "UPDATE packages SET body=? WHERE id=?", (json.dumps(ambiguous), created["id"])
            )
        assert teacher.get(url).json()["quality"]["verdict"] == "REJECT"
        for ack in (False, True):
            assert (
                teacher.post(url + "/approve", json={"acknowledged_warnings": ack}).status_code
                == 409
            )
        assert student.get(cards).json() == []
        edit["questions"][0]["choices"][0] = "232"
        corrected = teacher.put(url, json=edit).json()
        assert corrected["version"] == ambiguous["version"] + 1
        assert corrected["quality"]["verdict"] == "PASS"
        assert {c["id"]: c["status"] for c in corrected["quality"]["checks"]} == dict.fromkeys(
            ("ANSWER", "OUTCOME", "LANGUAGE", "ACCESS", "VISUAL"), "PASS"
        )
        assert student.get(cards).json() == []
        teacher.post(url + "/approve", json={"acknowledged_warnings": False}).raise_for_status()
        assert [c["package_id"] for c in student.get(cards).json()] == [created["id"]]
        delivered = student.get(url).json()
        assert delivered["version"] == corrected["version"]
        assert delivered["questions"][0]["choices"] == ["232", "342", "122", "124"]


def test_reject_verdict_stays_review_and_cannot_be_approved():
    rej = _load_contract("package_reject.json")
    fake = _FakeFlowProvider(
        generated_payload={"summary": rej["summary"], "questions": rej["questions"]},
        topic_payload={
            "status": "FAIL",
            "evidence": "Dikdörtgenin çevresi",
            "reason": "Yanlış konu.",
        },
    )
    with _client_with(fake) as client:
        created = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
        ).json()
        assert created["status"] == "review"
        assert created["quality"]["verdict"] == "REJECT"

        blocked = client.post(
            f"/api/v1/packages/{created['id']}/approve",
            json={"acknowledged_warnings": True},
        )
        assert blocked.status_code == 409
        assert blocked.json()["error"]["code"] == "CONFLICT"

        rejected = client.post(
            f"/api/v1/packages/{created['id']}/reject",
            json={"reason": "Kazanımla uyuşmuyor."},
        )
        assert rejected.status_code == 200
        assert rejected.json()["status"] == "rejected"

        conn = get_conn()
        try:
            row = conn.execute(
                "SELECT reject_reason FROM packages WHERE id = ?", (created["id"],)
            ).fetchone()
            assert row["reject_reason"] == "Kazanımla uyuşmuyor."
        finally:
            conn.close()


def test_unmatched_note_returns_422():
    no_match = _FakeFlowProvider(
        match_payload={"outcome_id": None, "confidence": "low", "evidence_quote": ""}
    )
    with _client_with(no_match) as client:
        bad = client.post(
            "/api/v1/packages/generate",
            json={"slot_id": "MON-2-6A", "date": "2026-12-14"},
        )
        assert bad.status_code == 422
        assert bad.json()["error"]["code"] == "VALIDATION_ERROR"


@pytest.mark.parametrize(
    ("day", "expected_outcome", "summary_fragment"),
    [
        ("2026-12-07", "MAT.6.1.1", "çarpanları"),
        ("2026-12-14", "MAT.6.1.2", "rakamlarını topla"),
    ],
)
def test_generate_without_note_uses_lesson_week(client, day, expected_outcome, summary_fragment):
    slot = {"slot_id": "MON-2-6A", "date": day}
    assert client.delete("/api/v1/notes", params=slot).status_code == 204
    response = client.post("/api/v1/packages/generate", json=slot)
    response.raise_for_status()
    pkg = response.json()
    assert pkg["match"] == {
        "outcome_id": expected_outcome,
        "confidence": "low",
        "is_estimated": True,
        "evidence_quote": "",
    }
    assert summary_fragment in pkg["summary"]
    assert pkg["status"] == "review"


def test_no_weekly_plan_requests_note_before_generation():
    fake = _FakeFlowProvider()
    slot = {"slot_id": "MON-2-6A", "date": "2026-12-21"}
    with _client_with(fake) as client:
        response = client.post("/api/v1/packages/generate", json=slot)
        assert response.status_code == 422
        assert "Ders notu girin" in response.json()["error"]["message"]
        assert not fake.calls
        assert client.get("/api/v1/packages/PKG-2026-12-21-MON-2-6A").status_code == 404

        client.post("/api/v1/notes", json={**slot, "text": "3 ile bölünebilme"}).raise_for_status()
        response = client.post("/api/v1/packages/generate", json=slot)
        response.raise_for_status()
        assert response.json()["match"]["is_estimated"] is False


def test_missing_package_returns_404():
    fake = _FakeFlowProvider()
    v2 = _load_contract("package_pass_v2.json")
    with _client_with(fake) as client:
        assert client.get("/api/v1/packages/PKG-NONE").status_code == 404
        assert (
            client.put(
                "/api/v1/packages/PKG-NONE",
                json={"summary": v2["summary"], "questions": v2["questions"]},
            ).status_code
            == 404
        )
        assert (
            client.post(
                "/api/v1/packages/PKG-NONE/approve",
                json={"acknowledged_warnings": False},
            ).status_code
            == 404
        )
        assert (
            client.post(
                "/api/v1/packages/PKG-NONE/reject",
                json={"reason": "Yok."},
            ).status_code
            == 404
        )
