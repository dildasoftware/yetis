from app.config import get_settings


def test_health_demo_defaults(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["mode"] == "DEMO"
    assert body["ai_ready"] is False
    assert body["features"]["ladder"] is False
    assert set(body["features"]) == {
        "tts",
        "journey",
        "content_links",
        "ladder",
        "parent_absence_count",
        "manual_attendance",
        "warmup",
        "return_plan",
        "offline",
    }


def test_health_live_without_key_is_not_ready(monkeypatch, client):
    monkeypatch.setenv("DEMO_MODE", "0")
    get_settings.cache_clear()
    body = client.get("/api/v1/health").json()
    assert body["mode"] == "LIVE"
    assert body["ai_ready"] is False


def test_health_live_with_key_is_ready(monkeypatch, client):
    monkeypatch.setenv("DEMO_MODE", "0")
    monkeypatch.setenv("AI_PROVIDER", "example")
    monkeypatch.setenv("AI_API_KEY", "not-a-real-key")
    get_settings.cache_clear()
    body = client.get("/api/v1/health").json()
    assert body["mode"] == "LIVE"
    assert body["ai_ready"] is True
    assert "not-a-real-key" not in str(body)


def test_feature_flag_is_reported(monkeypatch, client):
    monkeypatch.setenv("FEATURE_LADDER", "1")
    get_settings.cache_clear()
    assert client.get("/api/v1/health").json()["features"]["ladder"] is True


def test_init_db_creates_tables(client):
    from app.db import get_conn

    conn = get_conn()
    try:
        names = {
            row["name"]
            for row in conn.execute("SELECT name FROM sqlite_master WHERE type = 'table'")
        }
    finally:
        conn.close()
    assert {"notes", "packages", "progress", "attendance_manual", "ai_cache"} <= names


def test_seed_loaders_return_empty_when_files_missing(monkeypatch, tmp_path):
    from app import seed

    monkeypatch.setattr(seed, "SEED_DIR", tmp_path)
    assert seed.load_class() is None
    assert seed.load_timetable() == []
    assert seed.load_outcomes() == []
