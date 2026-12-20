import secrets
from contextlib import closing

from pydantic import SecretStr

from app import seed
from app.config import get_settings
from app.db import get_conn
from app.schemas.school import WeeklyPlan
from app.services.school_auth import provision_member

BASE = "/api/v1"
PLAN = BASE + "/students/S6A-01/return-plan"
DATES = {"from": "2026-11-12", "to": "2026-12-16"}


def enable(monkeypatch):
    monkeypatch.setenv("FEATURE_RETURN_PLAN", "1")
    get_settings.cache_clear()


def test_flag_and_dates(client, monkeypatch):
    assert client.get(PLAN, params=DATES).status_code == 404
    enable(monkeypatch)
    assert client.get(PLAN, params={"from": "2026-12-20", "to": "2026-12-01"}).status_code == 422
    assert client.get(PLAN, params={"from": "2025-12-01", "to": "2025-12-05"}).json() == []


def test_five_week_range_prerequisites_and_limit(client, monkeypatch):
    enable(monkeypatch)
    catalog = seed.load_outcomes()
    # Synthetic weekly plans reference the existing curriculum codes.
    sci = [o for o in catalog if o.subject == "SCI"][:6]
    math = [o for o in catalog if o.subject == "MATH"]
    changed = math[1].model_copy(update={"prerequisite_ids": [math[0].id]})
    monkeypatch.setattr(
        seed, "load_outcomes", lambda: [changed if o.id == changed.id else o for o in catalog]
    )
    monkeypatch.setattr(
        seed,
        "load_weekly_plan",
        lambda: [
            WeeklyPlan(
                grade=6, subject="MATH", week="2026-W51", topic="Test", outcome_ids=[changed.id] * 2
            ),
            WeeklyPlan(
                grade=6,
                subject="SCI",
                week="2026-W51",
                topic="Test",
                outcome_ids=[o.id for o in reversed(sci)],
            ),
        ],
    )
    sci_slot = next(s for s in seed.load_timetable() if s.subject == "SCI" and s.day == "WED")
    with closing(get_conn()) as db, db:
        db.execute(
            "INSERT OR IGNORE INTO attendance_manual VALUES(?,?,?,?)",
            ("2026-12-16", sci_slot.slot_id, "S6A-01", "manual"),
        )
    result = client.get(PLAN, params=DATES).json()
    assert [r["outcome_id"] for r in result] == [o.id for o in [math[0], changed, *sci]]
    assert [r["level"] for r in result] == [1] * 5 + [2] * 3
    assert all(r["is_estimated"] and r["package_id"] is None for r in result)
    assert client.post(PLAN + "/packages/" + sci[-1].id, params=DATES).status_code == 404


def test_prepare_review_approve_and_scoped_delivery(client, monkeypatch):
    enable(monkeypatch)
    outcome = "MAT.6.1.2"
    create = PLAN + "/packages/" + outcome
    response = client.post(create, params=DATES)
    assert response.is_success, response.text
    pid = response.json()["package_id"]
    assert client.post(create, params=DATES).json()["package_id"] == pid
    assert client.get(PLAN, params=DATES).json()[0]["package_id"] is None
    package = BASE + "/packages/" + pid
    review = client.get(package).json()
    assert (review["status"], review["version"], review["match"]["is_estimated"]) == (
        "review",
        1,
        True,
    )
    assert client.post(package + "/approve", json={"acknowledged_warnings": True}).is_success
    assert client.get(PLAN, params=DATES).json()[0]["package_id"] == pid
    pin = secrets.token_urlsafe()
    client.base_url = "https://testserver"
    client.cookies.clear()
    for sid in ("S6A-01", "S6A-02"):
        provision_member("student", sid, SecretStr(pin))
        assert client.post(
            BASE + "/auth/login", json={"role": "student", "student_id": sid, "pin": pin}
        ).is_success
        expected = 200 if sid == "S6A-01" else 403
        assert client.get(package).status_code == expected
        assert client.get(PLAN, params=DATES).status_code == expected
        assert client.post(create, params=DATES).status_code == 403
