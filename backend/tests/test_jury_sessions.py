import secrets
from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient

from app.config import get_settings
from app.jury_sessions import COOKIE, enable_jury_sessions
from app.main import create_app
from tests.test_progress import PKG_ID, save_contract_package


def test_two_jurors_can_change_the_same_student_independently(tmp_path, monkeypatch):
    pin = secrets.token_urlsafe(16)
    monkeypatch.setenv("DEMO_TEACHER_PIN", pin)
    monkeypatch.setenv("FEATURE_JOURNEY", "1")
    get_settings.cache_clear()
    app = create_app()
    enable_jury_sessions(app, tmp_path / "visitors", save_contract_package)
    cards = "/api/v1/students/S6A-01/packages"
    with (
        TestClient(app, base_url="https://localhost") as first,
        TestClient(app, base_url="https://localhost") as second,
    ):
        for visitor in (first, second):
            assert visitor.get(cards).status_code == 401
            assert visitor.get("/api/v1/auth/session").is_success
            assert visitor.post(
                "/api/v1/auth/login", json={"role": "teacher", "pin": pin}
            ).is_success
            assert visitor.get(cards).json()[0]["state"] == "not_started"
        assert first.cookies[COOKIE] != second.cookies[COOKIE]

        def answer(visitor, question, choice):
            return visitor.post(
                "/api/v1/progress",
                json={
                    "student_id": "S6A-01",
                    "package_id": PKG_ID,
                    "question_id": question,
                    "choice_index": choice,
                    "channel": "app",
                },
            )

        with ThreadPoolExecutor(max_workers=2) as pool:
            a = pool.submit(answer, first, "Q1", 1)
            b = pool.submit(answer, second, "Q2", 2)
            assert a.result().is_success and b.result().is_success
        assert first.get(cards).json()[0]["solved_question_ids"] == ["Q1"]
        assert second.get(cards).json()[0]["solved_question_ids"] == ["Q2"]
