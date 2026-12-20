"""Authenticated client for existing teacher workflow tests."""

import secrets
from contextlib import closing

from fastapi.testclient import TestClient

from app.db import get_conn, init_db
from app.services.school_auth import SESSION_SECONDS, _digest


def teacher_client(app):
    init_db()
    token = secrets.token_urlsafe()
    with closing(get_conn()) as db, db:
        db.execute(
            "INSERT INTO school_sessions VALUES (?, unixepoch() + ?)",
            (_digest(token), SESSION_SECONDS),
        )
    return TestClient(app, cookies={"yetis_school": token})
