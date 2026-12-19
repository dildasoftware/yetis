from app import seed
from app.config import get_settings
from tests.test_progress import save_contract_package


def test_warmup_returns_404_when_flag_off(client):
    save_contract_package()
    res = client.get(
        "/api/v1/warmup",
        params={"class_id": "6A", "subject": "MATH", "date": "2026-12-15"},
    )
    assert res.status_code == 404


def test_warmup_empty_when_no_prior_approved_package(client, monkeypatch):
    monkeypatch.setenv("FEATURE_WARMUP", "1")
    get_settings.cache_clear()

    empty = client.get(
        "/api/v1/warmup",
        params={"class_id": "6A", "subject": "MATH", "date": "2026-12-15"},
    )
    assert empty.status_code == 200
    assert empty.json() == []

    save_contract_package(status="review")
    review_only = client.get(
        "/api/v1/warmup",
        params={"class_id": "6A", "subject": "MATH", "date": "2026-12-15"},
    )
    assert review_only.status_code == 200
    assert review_only.json() == []

    save_contract_package(status="approved")
    same_day = client.get(
        "/api/v1/warmup",
        params={"class_id": "6A", "subject": "MATH", "date": "2026-12-14"},
    )
    assert same_day.status_code == 200
    assert same_day.json() == []


def test_warmup_returns_latest_approved_questions_without_student_names(client, monkeypatch):
    monkeypatch.setenv("FEATURE_WARMUP", "1")
    get_settings.cache_clear()
    save_contract_package(status="approved")

    res = client.get(
        "/api/v1/warmup",
        params={"class_id": "6A", "subject": "MATH", "date": "2026-12-15"},
    )
    assert res.status_code == 200
    questions = res.json()
    assert len(questions) == 3
    for q in questions:
        assert "answer_index" in q
        assert "text" in q and "choices" in q

    serialized = res.text
    for student in seed.load_class().students:
        assert student.display_name not in serialized


def test_warmup_unknown_class_is_404(client, monkeypatch):
    monkeypatch.setenv("FEATURE_WARMUP", "1")
    get_settings.cache_clear()
    res = client.get(
        "/api/v1/warmup",
        params={"class_id": "7B", "subject": "MATH", "date": "2026-12-15"},
    )
    assert res.status_code == 404


def test_health_reports_wave1_flags(client, monkeypatch):
    default_features = client.get("/api/v1/health").json()["features"]
    assert default_features["ladder"] is False
    assert default_features["parent_absence_count"] is False
    assert default_features["warmup"] is False

    monkeypatch.setenv("FEATURE_LADDER", "1")
    monkeypatch.setenv("FEATURE_PARENT_ABSENCE_COUNT", "1")
    monkeypatch.setenv("FEATURE_WARMUP", "1")
    get_settings.cache_clear()

    enabled_features = client.get("/api/v1/health").json()["features"]
    assert enabled_features["ladder"] is True
    assert enabled_features["parent_absence_count"] is True
    assert enabled_features["warmup"] is True
