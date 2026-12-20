from datetime import date

import pytest

from app.config import get_settings
from app.db import init_db
from app.services import attendance, dashboard, distribution, packages, progress, return_plan
from tests.test_progress import save_contract_package


@pytest.mark.parametrize("monthly", [False, True])
def test_actual_lesson_overrides_different_weekly_topic(monkeypatch, monthly):
    monkeypatch.setenv("FEATURE_RETURN_PLAN", "1")
    monkeypatch.setenv("FEATURE_PARENT_ABSENCE_COUNT", str(int(monthly)))
    get_settings.cache_clear()
    init_db()
    lesson = save_contract_package()
    day = date(2026, 12, 7)  # W50 plan covers factors, but this lesson covered divisibility.
    pkg = lesson.model_copy(update={"id": f"PKG-{day}-{lesson.slot_id}", "date": day.isoformat()})
    packages._save_package(pkg)
    sid = "S6A-12"
    attendance.record_absence(pkg.date, pkg.slot_id, [sid])
    assert progress.student_packages(sid)[0].topic == "Bölünebilme Kriterleri"
    assert dashboard.build_dashboard("6A", day).rows[0].topic == "Bölünebilme Kriterleri"
    message = distribution.parent_message(pkg.id, sid).text.lower()
    assert "bölünebilme" in message and "çarpan" not in message
    plan = {item.outcome_id: item for item in return_plan.build(sid, day, day)}
    assert not plan["MAT.6.1.2"].is_estimated
    assert all(item.is_estimated for key, item in plan.items() if key != "MAT.6.1.2")
    pkg.match.is_estimated = True
    packages._save_package(pkg)
    assert "bölünebilme" not in distribution.parent_message(pkg.id, sid).text.lower()


def test_wrong_weekday_is_rejected_for_notes_and_packages(client):
    lesson = {"date": "2026-12-08", "slot_id": "MON-2-6A"}
    note = client.post("/api/v1/notes", json={**lesson, "text": "Çarpanları inceledik."})
    package = client.post("/api/v1/packages/generate", json=lesson)
    assert note.status_code == package.status_code == 422


def test_approved_lesson_keeps_its_note_and_allows_same_note_retry(client):
    lesson = {"slot_id": "MON-2-6A", "date": "2026-12-14"}
    original = {**lesson, "text": "Üç ile bölünebilmeyi inceledik."}
    client.post("/api/v1/notes", json=original).raise_for_status()
    save_contract_package()
    client.post("/api/v1/notes", json=original).raise_for_status()
    assert client.post("/api/v1/notes", json={**lesson, "text": "Farklı konu."}).status_code == 409
    assert client.delete("/api/v1/notes", params=lesson).status_code == 409
