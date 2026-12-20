import pytest

from app import seed
from app.config import get_settings
from tests.school_client import teacher_client


@pytest.fixture(autouse=True)
def isolated_settings(monkeypatch, tmp_path):
    """Her test geçici veritabanı ve temiz ayarlarla çalışır; geliştiricinin .env'i karışmaz."""
    for name in list(get_settings().model_dump()):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("DEMO_MODE", "1")
    monkeypatch.setenv("DB_PATH", str(tmp_path / "test.sqlite3"))
    monkeypatch.chdir(tmp_path)  # backend/.env okunmasın
    get_settings.cache_clear()
    for loader in (
        seed.load_class,
        seed.load_timetable,
        seed.load_attendance,
        seed.load_weekly_plan,
        seed.load_outcomes,
        seed.load_catalog,
        seed.load_notes,
    ):
        loader.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def client():
    from app.main import create_app

    with teacher_client(create_app()) as test_client:
        yield test_client
