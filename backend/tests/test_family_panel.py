import secrets

from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.main import create_app
from app.services.school_auth import enroll, provision_member
from tests.test_progress import PKG_ID, save_contract_package


def test_family_overview_counts_and_curriculum():
    base = "/api/v1"
    sid = "S6A-01"
    pin = secrets.token_urlsafe()
    with TestClient(create_app(), base_url="https://school.test") as client:
        save_contract_package()
        provision_member("parent", sid, SecretStr(pin))
        assert client.post(
            f"{base}/auth/login", json={"role": "parent", "student_id": sid, "pin": pin}
        ).is_success

        before = client.get(f"{base}/students/{sid}/family-overview")
        assert before.status_code == 200
        data = before.json()
        assert data["stats"]["absent_days"] == 1
        assert data["stats"]["missed_lessons"] == 1
        assert data["stats"]["caught_up_lessons"] == 0
        assert data["stats"]["pending_lessons"] == 1
        assert data["stats"]["completion_percent"] == 0
        assert data["attendance"][0]["date"] == "2026-12-14"
        assert data["attendance"][0]["caught_up_at"] is None

        curriculum = {item["subject"]: item for item in data["curriculum"]}
        assert curriculum["MATH"]["current_outcome_id"] == "MAT.6.1.2"
        assert curriculum["MATH"]["completed_outcomes"] == 2
        assert curriculum["MATH"]["total_outcomes"] == 4
        assert curriculum["MATH"]["progress_percent"] == 50
        assert curriculum["SCI"]["current_outcome_id"] == "FB.6.6.1"
        assert curriculum["SCI"]["completed_outcomes"] == 7
        assert curriculum["SCI"]["total_outcomes"] == 9
        assert curriculum["SCI"]["progress_percent"] == 78

        client.post(f"{base}/auth/logout").raise_for_status()

        student_pin = secrets.token_urlsafe()
        provision_member("student", sid, SecretStr(student_pin))
        assert client.post(
            f"{base}/auth/login", json={"role": "student", "student_id": sid, "pin": student_pin}
        ).is_success
        pkg = client.get(f"{base}/packages/{PKG_ID}").json()
        for q in pkg["questions"]:
            resp = client.post(
                f"{base}/progress",
                json={
                    "student_id": sid,
                    "package_id": PKG_ID,
                    "question_id": q["id"],
                    "choice_index": q["answer_index"],
                    "channel": "app",
                },
            )
            assert resp.status_code == 200
        client.post(f"{base}/auth/logout").raise_for_status()

        assert client.post(
            f"{base}/auth/login", json={"role": "parent", "student_id": sid, "pin": pin}
        ).is_success
        after = client.get(f"{base}/students/{sid}/family-overview").json()
        assert after["stats"]["caught_up_lessons"] == 1
        assert after["stats"]["caught_up_days"] == 1
        assert after["stats"]["pending_lessons"] == 0
        assert after["stats"]["completion_percent"] == 100
        assert after["attendance"][0]["state"] == "done"
        assert after["attendance"][0]["caught_up_at"] is not None
        assert len(after["stats"]["caught_up_dates"]) == 1


def test_family_messages_parent_and_teacher_flow():
    base = "/api/v1"
    sid = "S6A-01"
    parent_pin = secrets.token_urlsafe()
    teacher_pin = secrets.token_urlsafe()
    with TestClient(create_app(), base_url="https://school.test") as client:
        save_contract_package()
        provision_member("parent", sid, SecretStr(parent_pin))
        enroll(SecretStr(teacher_pin))

        assert client.post(
            f"{base}/auth/login", json={"role": "parent", "student_id": sid, "pin": parent_pin}
        ).is_success
        bad = client.post(f"{base}/students/{sid}/family-messages", json={"body": "a"})
        assert bad.status_code == 422

        sent = client.post(
            f"{base}/students/{sid}/family-messages",
            json={"body": "Bu konuyu evde nasıl destekleyebiliriz?", "package_id": PKG_ID},
        )
        assert sent.status_code == 201
        msg = sent.json()
        assert msg["sender_role"] == "parent"
        assert msg["student_id"] == sid
        assert client.get(f"{base}/students/{sid}/family-messages").json()[0]["id"] == msg["id"]
        client.post(f"{base}/auth/logout").raise_for_status()

        assert client.post(
            f"{base}/auth/login", json={"role": "teacher", "student_id": "", "pin": teacher_pin}
        ).is_success
        all_msgs = client.get(f"{base}/family-messages").json()
        assert len(all_msgs) == 1
        assert all_msgs[0]["body"] == "Bu konuyu evde nasıl destekleyebiliriz?"

        reply = client.post(
            f"{base}/students/{sid}/family-messages",
            json={"body": "Rakamları toplama oyunu oynayabilirsiniz."},
        )
        assert reply.status_code == 201
        assert reply.json()["sender_role"] == "teacher"
        thread = client.get(f"{base}/students/{sid}/family-messages").json()
        assert [item["sender_role"] for item in thread] == ["teacher", "parent"]
