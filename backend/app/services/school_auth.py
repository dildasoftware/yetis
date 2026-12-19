"""Provider-neutral school login and local demo sessions. No credentials in logs."""

import hashlib
import secrets
import time
from contextlib import closing
from typing import Protocol

from pydantic import SecretStr

from app.config import get_settings
from app.db import get_conn
from app.errors import AppError, ConflictError

SESSION_SECONDS = 3600
MAX_FAILURES = 5


class AuthProvider(Protocol):
    def login(self, pin: SecretStr) -> str: ...
    def verify(self, token: str) -> str | None: ...
    def revoke(self, token: str) -> None: ...


def _hash_pin(pin: SecretStr, salt: bytes) -> bytes:
    return hashlib.scrypt(pin.get_secret_value().encode(), salt=salt, n=2**14, r=8, p=1)


def _digest(token: str) -> bytes:
    return hashlib.sha256(token.encode()).digest()


def can_enroll() -> bool:
    if get_settings().DEMO_TEACHER_PIN.get_secret_value() or not get_settings().DEMO_MODE:
        return False
    with closing(get_conn()) as db:
        return db.execute("SELECT 1 FROM demo_teacher").fetchone() is None


def enroll(pin: SecretStr) -> None:
    salt = secrets.token_bytes(16)
    with closing(get_conn()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        if not can_enroll():
            raise ConflictError("Öğretmen PIN’i zaten ayarlı.")
        db.execute("INSERT INTO demo_teacher VALUES(1,?,?)", (salt, _hash_pin(pin, salt)))


class DemoAuthProvider:
    def login(self, pin: SecretStr) -> str:
        now = int(time.time())
        with closing(get_conn()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM login_failures WHERE at <= ?", (now - 300,))
            if db.execute("SELECT count(*) FROM login_failures").fetchone()[0] >= MAX_FAILURES:
                raise AppError("RATE_LIMIT", "Giriş için biraz bekleyin.", 429)
            configured = get_settings().DEMO_TEACHER_PIN.get_secret_value()
            if configured.strip():
                valid = secrets.compare_digest(configured.encode(), pin.get_secret_value().encode())
            else:
                row = db.execute("SELECT salt, verifier FROM demo_teacher").fetchone()
                valid = bool(
                    row
                    and get_settings().DEMO_MODE
                    and secrets.compare_digest(_hash_pin(pin, row["salt"]), row["verifier"])
                )
            if valid:
                token = secrets.token_urlsafe(32)
                db.execute("DELETE FROM school_sessions WHERE expires <= ?", (now,))
                db.execute(
                    "INSERT INTO school_sessions VALUES(?,?)",
                    (_digest(token), now + SESSION_SECONDS),
                )
                return token
            db.execute("INSERT INTO login_failures VALUES(?)", (now,))
        raise AppError("AUTH_REQUIRED", "Öğretmen girişi doğrulanamadı.", 401)

    def verify(self, token: str) -> str | None:
        if not token:
            return None
        with closing(get_conn()) as db:
            row = db.execute(
                "SELECT 1 FROM school_sessions WHERE digest=? AND expires>?",
                (_digest(token), int(time.time())),
            ).fetchone()
        return "teacher" if row else None

    def revoke(self, token: str) -> None:
        with closing(get_conn()) as db, db:
            db.execute("DELETE FROM school_sessions WHERE digest=?", (_digest(token),))


def auth_provider() -> AuthProvider:
    providers = {"demo": DemoAuthProvider}
    return providers[get_settings().AUTH_PROVIDER]()
