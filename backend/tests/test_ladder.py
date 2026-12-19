from datetime import date

from app.config import get_settings
from app.services.ladder import LadderRow, business_days_between, compute_ladder
from tests.test_dashboard import _play_demo
from tests.test_progress import PKG_ID, save_contract_package


def test_business_days_between_skips_weekends():
    assert business_days_between(date(2026, 12, 14), date(2026, 12, 14)) == 0
    assert business_days_between(date(2026, 12, 14), date(2026, 12, 13)) == 0
    assert business_days_between(date(2026, 12, 14), date(2026, 12, 16)) == 2
    assert business_days_between(date(2026, 12, 11), date(2026, 12, 14)) == 1
    assert business_days_between(date(2026, 12, 11), date(2026, 12, 15)) == 2


def test_compute_ladder_rules_and_priority():
    cfg = get_settings()
    today = date(2026, 12, 16)
    rows = [
        LadderRow("S-DONE", "P1", "done", approved_on=date(2026, 12, 1), beyond_return_plan=True),
        LadderRow("S-THRESH", "P1", "stuck", approved_on=date(2026, 12, 10)),
        LadderRow("S-STUCK", "P1", "stuck", approved_on=date(2026, 12, 16)),
        LadderRow("S-LATE", "P1", "not_started", approved_on=date(2026, 12, 14)),
        LadderRow("S-EARLY", "P1", "not_started", approved_on=date(2026, 12, 15)),
        LadderRow(
            "S-BEYOND", "P1", "in_progress", approved_on=date(2026, 12, 16), beyond_return_plan=True
        ),
    ]
    absent_days = {"S-DONE": 10, "S-THRESH": 5, "S-STUCK": 1, "S-LATE": 1, "S-EARLY": 1}

    result = compute_ladder(rows, absent_days, today, cfg)
    by_student = {item.student_id: (item.level, item.reason) for item in result}

    assert by_student == {
        "S-THRESH": (3, "threshold"),
        "S-STUCK": (2, "stuck"),
        "S-LATE": (2, "not_started_2_days"),
        "S-BEYOND": (2, "beyond_return_plan"),
    }


def test_dashboard_omits_school_catchup_when_flag_off(client):
    save_contract_package()
    res = client.get("/api/v1/dashboard", params={"class_id": "6A", "date": "2026-12-16"})
    assert res.status_code == 200
    assert "school_catchup" not in res.json()


def test_demo_step_9_school_catchup(client, monkeypatch):
    monkeypatch.setenv("FEATURE_LADDER", "1")
    get_settings.cache_clear()
    save_contract_package()
    _play_demo(client)

    res = client.get("/api/v1/dashboard", params={"class_id": "6A", "date": "2026-12-16"})
    assert res.status_code == 200
    catchup = res.json()["school_catchup"]
    by_student = {
        item["student_id"]: (item["package_id"], item["level"], item["reason"]) for item in catchup
    }

    assert by_student == {
        "S6A-01": (PKG_ID, 2, "stuck"),
        "S6A-03": (PKG_ID, 2, "not_started_2_days"),
        "S6A-04": (PKG_ID, 3, "threshold"),
    }
    assert "S6A-02" not in by_student
