import secrets
from contextlib import closing

import pytest
from fastapi.testclient import TestClient

from app.config import get_settings
from app.db import get_conn
from app.main import create_app
from app.services.parent_templates import FORBIDDEN_WORDS

BASE = "/api/v1"
SLOT = {"date": "2026-12-14", "slot_id": "MON-2-6A"}
STUDENT = {"student_id": "S6A-01"}


@pytest.fixture
def school(isolated_settings):
    with TestClient(create_app(), base_url="https://school.test") as client:
        yield client


def enter(client, monkeypatch):
    pin = secrets.token_urlsafe()
    monkeypatch.setenv("DEMO_TEACHER_PIN", pin)
    get_settings.cache_clear()
    result = client.post(BASE + "/auth/login", json={"pin": pin})
    assert result.status_code == 200
    assert "HttpOnly" in result.headers["set-cookie"]
    assert "Secure" in result.headers["set-cookie"]
    assert client.get(BASE + "/auth/session").json()["role"] == "teacher"


def lesson(client):
    note = client.post(
        BASE + "/notes",
        json={**SLOT, "text": "3 ile bölünebilme, rakamları toplama yöntemi, market fişi örneği."},
    )
    assert note.is_success
    pkg = client.post(BASE + "/packages/generate", json=SLOT).raise_for_status().json()
    url = BASE + "/packages/" + pkg["id"]
    pkg["summary"] = pkg["summary"].replace(
        "Önce kırmızıyla gösterilen rakamları toplarız", "Bu rakamları toplarız"
    )
    q = pkg["questions"][0]
    q["answer_index"] = q["choices"].index("315")
    assert client.put(url, json=pkg).raise_for_status().json()["quality"]["verdict"] == "PASS"
    return url


def test_approved_note_to_private_idempotent_sms(school, monkeypatch):
    monkeypatch.setenv("FEATURE_PARENT_ABSENCE_COUNT", "1")
    monkeypatch.setenv("SMS_RATE_PER_MIN", "1")
    enter(school, monkeypatch)
    url = lesson(school)
    assert school.post(url + "/sms", json=STUDENT).status_code == 409
    school.post(url + "/approve", json={"acknowledged_warnings": False}).raise_for_status()
    assert school.post(url + "/sms", json={"student_id": "S6A-10"}).status_code == 404
    assert school.post(url + "/sms", json={**STUDENT, "text": "override"}).status_code == 422
    msg = school.get(url + "/parent-message", params=STUDENT).raise_for_status().json()["text"]
    result = school.post(url + "/sms", json=STUDENT).raise_for_status().json()
    assert result["status"] == "simulated" and result["text"] == msg
    assert result["created"] > 0 and not result["duplicate"]
    assert len(msg) <= 300 and "Ahmet" not in msg
    assert all(word not in msg.casefold() for word in FORBIDDEN_WORDS)
    assert school.post(url + "/sms", json=STUDENT).json() == {**result, "duplicate": True}
    assert school.post(url + "/sms", json={"student_id": "S6A-02"}).status_code == 429
    with closing(get_conn()) as db:
        rows = db.execute("SELECT status,text FROM sms_outbox").fetchall()
    assert [dict(row) for row in rows] == [{"status": "simulated", "text": msg}]
    assert school.get(BASE + "/sms/outbox").json() == [
        {k: v for k, v in result.items() if k != "duplicate"}
    ]
    school.post(BASE + "/auth/logout").raise_for_status()
    assert school.post(url + "/sms", json=STUDENT).status_code == 401
    assert school.get(BASE + "/sms/outbox").status_code == 401


@pytest.mark.parametrize("unsafe_text", ["a" * 301, "Sayın veli, neden?"])
def test_rejects_invalid_server_message_before_recording(school, monkeypatch, unsafe_text):
    from types import SimpleNamespace

    from app.services import distribution

    enter(school, monkeypatch)
    url = lesson(school)
    school.post(url + "/approve", json={"acknowledged_warnings": False}).raise_for_status()
    monkeypatch.setattr(
        distribution, "parent_message", lambda *_: SimpleNamespace(text=unsafe_text)
    )
    assert school.post(url + "/sms", json=STUDENT).status_code == 422
    assert school.get(BASE + "/sms/outbox").json() == []


def test_previous_local_receipt_is_kept_on_repeat(school, monkeypatch):
    enter(school, monkeypatch)
    url = lesson(school)
    school.post(url + "/approve", json={"acknowledged_warnings": False}).raise_for_status()
    original = school.post(url + "/sms", json=STUDENT).raise_for_status().json()
    with closing(get_conn()) as db, db:
        db.execute("UPDATE sms_outbox SET status='recorded'")
    repeated = school.post(url + "/sms", json=STUDENT).raise_for_status().json()
    assert repeated == {**original, "duplicate": True}
    assert len(school.get(BASE + "/sms/outbox").json()) == 1


def test_only_loopback_can_enroll(school, isolated_settings):
    pin = secrets.token_urlsafe()
    assert school.post(BASE + "/auth/setup", json={"pin": pin}).status_code == 403
    with TestClient(
        create_app(), base_url="http://127.0.0.1", client=("127.0.0.1", 15001)
    ) as local:
        assert local.get(BASE + "/auth/session").json()["setup"]
        assert local.post(BASE + "/auth/setup", json={"pin": pin}).status_code == 204
        assert not local.get(BASE + "/auth/session").json()["setup"]
        assert local.post(BASE + "/auth/setup", json={"pin": pin}).status_code == 403
        assert local.post(BASE + "/auth/login", json={"pin": pin}).status_code == 200
