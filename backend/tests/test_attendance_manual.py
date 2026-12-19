from datetime import date

import pytest

from app import seed
from app.config import get_settings
from app.db import get_conn, init_db
from app.errors import ValidationFailedError
from app.schemas.school import LessonSlot
from app.services.attendance import absent_streak, expand_range


def _enable_manual_attendance(monkeypatch) -> None:
    monkeypatch.setenv("FEATURE_MANUAL_ATTENDANCE", "1")
    get_settings.cache_clear()


def test_manual_attendance_endpoints_return_404_when_flag_off(client):
    res_single = client.post(
        "/api/v1/attendance",
        json={"date": "2026-12-15", "slot_id": "TUE-1-6A", "absent_student_ids": ["S6A-06"]},
    )
    assert res_single.status_code == 404
    assert res_single.json()["error"]["code"] == "NOT_FOUND"

    res_range = client.post(
        "/api/v1/attendance/range",
        json={"student_id": "S6A-06", "from_date": "2026-11-02", "to_date": "2026-11-06"},
    )
    assert res_range.status_code == 404
    assert res_range.json()["error"]["code"] == "NOT_FOUND"

    # Bayrak kapalıyken seed verisiyle mevcut /missed akışı bozulmaz.
    missed = client.get("/api/v1/missed", params={"class_id": "6A", "date": "2026-12-14"})
    assert missed.status_code == 200
    assert len(missed.json()["slots"][0]["absent_students"]) == 4


def test_record_absence_integrates_with_missed_and_streak_without_duplicates(client, monkeypatch):
    _enable_manual_attendance(monkeypatch)
    payload = {
        "date": "2026-12-15",
        "slot_id": "TUE-1-6A",
        "absent_student_ids": ["S6A-06", "S6A-06"],
    }
    first = client.post("/api/v1/attendance", json=payload)
    assert first.status_code == 200
    data = first.json()
    assert data["source"] == "manual"
    assert data["absent_student_ids"] == ["S6A-06"]

    # Aynı kayıt tekrar gönderilse de SQLite'ta tek satır kalır.
    second = client.post("/api/v1/attendance", json=payload)
    assert second.status_code == 200

    conn = get_conn()
    try:
        count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM attendance_manual WHERE date = ? AND student_id = ?",
            ("2026-12-15", "S6A-06"),
        ).fetchone()["cnt"]
        assert count == 1
    finally:
        conn.close()

    missed = client.get("/api/v1/missed", params={"class_id": "6A", "date": "2026-12-15"})
    assert missed.status_code == 200
    assert missed.json()["slots"][0]["absent_students"][0]["id"] == "S6A-06"
    assert absent_streak("S6A-06", date(2026, 12, 15)) == 1


def test_expand_range_five_weeks_skips_weekends_and_deduplicates(client, monkeypatch):
    _enable_manual_attendance(monkeypatch)
    weekly_slots = len(seed.load_timetable())

    res = client.post(
        "/api/v1/attendance/range",
        json={"student_id": "S6A-07", "from_date": "2026-11-02", "to_date": "2026-12-06"},
    )
    assert res.status_code == 200
    created = res.json()
    assert len(created) == 5 * weekly_slots
    assert all(date.fromisoformat(item["date"]).weekday() < 5 for item in created)
    assert all(item["source"] == "manual" for item in created)

    # Aynı aralık tekrar gönderildiğinde çift kayıt eklenmez.
    dup = client.post(
        "/api/v1/attendance/range",
        json={"student_id": "S6A-07", "from_date": "2026-11-02", "to_date": "2026-12-06"},
    )
    assert dup.status_code == 200
    assert dup.json() == []


def test_expand_range_skips_days_without_lessons_and_validates_dates():
    init_db()
    custom_timetable = [
        LessonSlot(
            slot_id="MON-2-6A",
            day="MON",
            period=2,
            subject="MATH",
            grade=6,
            teacher_id="TCH-MATH-1",
        )
    ]
    created = expand_range(
        "S6A-08",
        date(2026, 11, 2),
        date(2026, 11, 8),
        timetable=custom_timetable,
    )
    assert len(created) == 1
    assert created[0].date == "2026-11-02"
    assert created[0].slot_id == "MON-2-6A"

    with pytest.raises(ValidationFailedError):
        expand_range("S6A-08", date(2026, 12, 10), date(2026, 12, 1))


def test_reason_field_is_rejected_with_422(client, monkeypatch):
    _enable_manual_attendance(monkeypatch)
    single = client.post(
        "/api/v1/attendance",
        json={
            "date": "2026-12-15",
            "slot_id": "TUE-1-6A",
            "absent_student_ids": ["S6A-06"],
            "reason": "hastalık",
        },
    )
    assert single.status_code == 422
    assert single.json()["error"]["code"] == "VALIDATION_ERROR"

    rng = client.post(
        "/api/v1/attendance/range",
        json={
            "student_id": "S6A-06",
            "from_date": "2026-11-02",
            "to_date": "2026-11-06",
            "reason": "mevsimlik iş",
        },
    )
    assert rng.status_code == 422
    assert rng.json()["error"]["code"] == "VALIDATION_ERROR"


@pytest.mark.parametrize("bad_date", ["2026-12-15", "2026-12-19"])
def test_record_absence_rejects_mismatched_weekday_and_writes_no_row(client, monkeypatch, bad_date):
    _enable_manual_attendance(monkeypatch)
    res = client.post(
        "/api/v1/attendance",
        json={"date": bad_date, "slot_id": "MON-2-6A", "absent_student_ids": ["S6A-06"]},
    )
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "VALIDATION_ERROR"

    conn = get_conn()
    try:
        count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM attendance_manual WHERE date = ? AND slot_id = ?",
            (bad_date, "MON-2-6A"),
        ).fetchone()["cnt"]
        assert count == 0
    finally:
        conn.close()

    missed = client.get("/api/v1/missed", params={"class_id": "6A", "date": bad_date})
    assert missed.status_code == 200
    assert all(slot["slot_id"] != "MON-2-6A" for slot in missed.json()["slots"])


def test_record_absence_accepts_matching_monday(client, monkeypatch):
    _enable_manual_attendance(monkeypatch)
    res = client.post(
        "/api/v1/attendance",
        json={"date": "2026-12-21", "slot_id": "MON-2-6A", "absent_student_ids": ["S6A-06"]},
    )
    assert res.status_code == 200
    assert res.json()["date"] == "2026-12-21"
    assert res.json()["slot_id"] == "MON-2-6A"

    missed = client.get("/api/v1/missed", params={"class_id": "6A", "date": "2026-12-21"})
    assert missed.status_code == 200
    slots = missed.json()["slots"]
    assert any(slot["slot_id"] == "MON-2-6A" for slot in slots)


@pytest.mark.parametrize("bad_date", ["2026-12-15", "2026-12-19"])
def test_record_absence_mismatched_weekday_still_404_when_flag_off(client, bad_date):
    res = client.post(
        "/api/v1/attendance",
        json={"date": bad_date, "slot_id": "MON-2-6A", "absent_student_ids": ["S6A-06"]},
    )
    assert res.status_code == 404
    assert res.json()["error"]["code"] == "NOT_FOUND"
