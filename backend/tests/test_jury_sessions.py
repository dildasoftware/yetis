import secrets
from concurrent.futures import ThreadPoolExecutor

from fastapi.testclient import TestClient
from pydantic import SecretStr

from app.config import get_settings
from app.jury_sessions import COOKIE, enable_jury_sessions
from app.main import create_app
from app.services.school_auth import provision_member
from tests.test_progress import PKG_ID, save_contract_package


def test_public_code_login_registration_and_school_separation(tmp_path, monkeypatch):
    private_pin = secrets.token_urlsafe(24)
    monkeypatch.setenv("DEMO_TEACHER_PIN", private_pin)
    get_settings.cache_clear()
    app = create_app()

    def seed():
        for role in ("student", "parent"):
            provision_member(role, "S6A-01", SecretStr(private_pin))

    enable_jury_sessions(app, tmp_path / "visitors", seed)
    app.state.public_demo = True
    base = "/api/v1/auth"
    with TestClient(app, base_url="https://school.test") as client:
        assert client.get(base + "/session").json()["quick_demo"]
        for role, code in [("teacher", ""), ("student", "1"), ("parent", "S6A-01")]:
            body = {"role": role, "student_id": code, "pin": "1"}
            assert client.post(base + "/login", json=body).json()["role"] == role
            client.post(base + "/logout").raise_for_status()
        for role in ("student", "parent"):
            pin = secrets.token_urlsafe()
            result = client.post(
                base + "/register", json={"invite": "1", "demo_role": role, "pin": pin}
            )
            assert result.json() == {"student_id": "S6A-02", "role": role}
            client.post(base + "/login", json={**result.json(), "pin": pin}).raise_for_status()
            client.post(base + "/logout").raise_for_status()
        assert (
            client.post(
                base + "/login", json={"role": "student", "student_id": "S6A-02", "pin": "1"}
            ).status_code
            == 401
        )
    with TestClient(app, base_url="http://school.test") as remote:
        session = remote.get(base + "/session").json()
        assert session["secure_entry_required"] and "quick_demo" not in session
        assert remote.post(base + "/login", json={"pin": "1"}).status_code == 403
    with TestClient(create_app(), base_url="https://school.test") as school:
        assert "quick_demo" not in school.get(base + "/session").json()
        assert school.post(base + "/login", json={"role": "teacher", "pin": "1"}).status_code == 401
        assert (
            school.post(
                base + "/register", json={"invite": "1", "demo_role": "parent", "pin": private_pin}
            ).status_code
            == 400
        )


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
