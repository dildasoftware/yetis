import secrets
from contextlib import closing

from fastapi.testclient import TestClient

from app.db import get_conn
from app.main import create_app


def test_invites_activate_one_role_once_and_preserve_existing_account():
    base = "/api/v1/auth"
    role = {"student_id": "S6A-01", "role": "parent"}
    pin = secrets.token_urlsafe()
    with TestClient(create_app(), base_url="http://localhost", client=("127.0.0.1", 1234)) as c:
        assert c.post(base + "/invites", json=role).status_code == 401
        c.post(base + "/setup", json={"pin": pin}).raise_for_status()
        c.post(base + "/login", json={"pin": pin}).raise_for_status()
        old = c.post(base + "/invites", json=role).json()["invite"]
        new = c.post(base + "/invites", json=role).json()["invite"]
        member_pin = secrets.token_urlsafe()
        body = {"invite": new, "pin": member_pin}
        assert c.post(base + "/register", json={**body, "invite": old}).status_code == 400
        assert c.post(base + "/register", json=body).json() == role
        assert c.post(base + "/register", json=body).status_code == 400
        assert c.post(base + "/invites", json=role).status_code == 409
        student = c.post(base + "/invites", json={**role, "role": "student"}).json()["invite"]
        with closing(get_conn()) as db, db:
            db.execute("UPDATE school_invites SET expires=0")
        assert c.post(base + "/register", json={**body, "invite": student}).status_code == 400
        c.post(base + "/logout").raise_for_status()
        assert c.post(base + "/login", json={**role, "pin": member_pin}).json() == role
        assert c.post(base + "/invites", json=role).status_code == 401
