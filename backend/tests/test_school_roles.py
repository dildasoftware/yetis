import secrets

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.main import create_app
from app.services.school_auth import provision_member
from tests.test_progress import PKG_ID, save_contract_package


@pytest.mark.parametrize("role", ["student", "parent"])
def test_scoped_member_session(role):
    base = "/api/v1"
    sid = "S6A-01"
    pin = secrets.token_urlsafe()
    with TestClient(create_app(), base_url="https://school.test") as client:
        save_contract_package()
        provision_member(role, sid, SecretStr(pin))
        path = f"{base}/students/{sid}/packages"
        assert client.get(path).status_code == 401
        assert client.post(
            base + "/auth/login", json={"role": role, "student_id": sid, "pin": pin}
        ).is_success
        assert client.get(path).json()[0]["package_id"] == PKG_ID
        assert client.get(base + "/students/S6A-02/packages").status_code == 403
        assert (
            client.get(
                base + "/dashboard", params={"class_id": "6A", "date": "2026-12-14"}
            ).status_code
            == 403
        )
        roster = client.get(base + "/classes/6A")
        message = base + f"/packages/{PKG_ID}/parent-message"
        if role == "student":
            assert client.post(message + "/acknowledge").status_code == 403
            assert client.get(base + f"/students/{sid}/family-overview").status_code == 403
            assert client.get(base + f"/students/{sid}/family-messages").status_code == 403
            assert (
                client.post(
                    base + f"/students/{sid}/family-messages", json={"body": "Merhaba"}
                ).status_code
                == 403
            )
            assert client.get(base + "/family-messages").status_code == 403
            assert [s["id"] for s in roster.json()["students"]] == [sid]
            assert client.get(base + f"/packages/{PKG_ID}").status_code == 200
            assert client.get(message, params={"student_id": sid}).status_code == 403
        else:
            assert roster.status_code == 403
            assert client.get(base + f"/students/{sid}/family-overview").status_code == 200
            assert client.get(base + "/students/S6A-02/family-overview").status_code == 403
            assert client.get(base + f"/students/{sid}/family-messages").status_code == 200
            assert client.get(base + "/students/S6A-02/family-messages").status_code == 403
            assert (
                client.post(
                    base + "/students/S6A-02/family-messages", json={"body": "Merhaba"}
                ).status_code
                == 403
            )
            assert client.get(base + "/family-messages").status_code == 403
            assert client.get(message, params={"student_id": sid}).is_success
            assert client.get(message, params={"student_id": "S6A-02"}).status_code == 403
            assert (
                client.post(base + "/packages/unassigned/parent-message/acknowledge").status_code
                == 403
            )
            assert (
                client.get(message, params={"student_id": sid}).json().get("acknowledged_at")
                is None
            )
            receipt = client.post(message + "/acknowledge").json()
            assert isinstance(receipt["acknowledged_at"], int)
            assert client.post(message + "/acknowledge").json() == receipt
            assert (
                client.get(message, params={"student_id": sid}).json()["acknowledged_at"]
                == receipt["acknowledged_at"]
            )
        client.post(base + "/auth/logout").raise_for_status()
        assert client.get(path).status_code == 401
