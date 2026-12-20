"""Provider-neutral school login and local demo sessions. No credentials in logs."""

import hashlib
import secrets
import time
from contextlib import closing
from typing import Literal, Protocol

from pydantic import BaseModel, SecretStr

from app.config import get_settings
from app.db import get_conn
from app.errors import AppError, ConflictError

SESSION_SECONDS = 3600
MAX_FAILURES = 5
Role = Literal["teacher", "student", "parent"]


class Identity(BaseModel):
    role: Role
    expires: int | None = None
    student_id: str | None = None


class AuthProvider(Protocol):
    def login(self, pin: SecretStr, role: Role = "teacher", student_id: str = "") -> str: ...
    def verify(self, token: str) -> Identity | None: ...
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
    def login(self, pin: SecretStr, role: Role = "teacher", student_id: str = "") -> str:
        now = int(time.time())
        with closing(get_conn()) as db, db:
            db.execute("BEGIN IMMEDIATE")
            db.execute("DELETE FROM login_failures WHERE at <= ?", (now - 300,))
            if db.execute("SELECT count(*) FROM login_failures").fetchone()[0] >= MAX_FAILURES:
                raise AppError("RATE_LIMIT", "Giriş için biraz bekleyin.", 429)
            configured = get_settings().DEMO_TEACHER_PIN.get_secret_value()
            if role != "teacher":
                account = db.execute(
                    "SELECT salt, verifier FROM member_accounts WHERE role=? AND student_id=?",
                    (role, student_id),
                ).fetchone()
                candidate = _hash_pin(pin, account["salt"] if account else bytes(16))
                valid = account is not None and secrets.compare_digest(
                    candidate, account["verifier"]
                )
            elif configured.strip():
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
                if role == "teacher":
                    db.execute(
                        "INSERT INTO school_sessions VALUES(?,?)",
                        (_digest(token), now + SESSION_SECONDS),
                    )
                else:
                    db.execute("DELETE FROM member_sessions WHERE expires <= ?", (now,))
                    db.execute(
                        "INSERT INTO member_sessions VALUES(?,?,?,?)",
                        (_digest(token), now + SESSION_SECONDS, role, student_id),
                    )
                return token
            db.execute("INSERT INTO login_failures VALUES(?)", (now,))
        raise AppError("AUTH_REQUIRED", "Giriş bilgileri doğrulanamadı.", 401)

    def verify(self, token: str) -> Identity | None:
        if not token:
            return None
        with closing(get_conn()) as db:
            row = db.execute(
                "SELECT 1 FROM school_sessions WHERE digest=? AND expires>?",
                (_digest(token), int(time.time())),
            ).fetchone()
            if row:
                return Identity(role="teacher")
            member = db.execute(
                "SELECT role, student_id, expires FROM member_sessions "
                "WHERE digest=? AND expires>?",
                (_digest(token), int(time.time())),
            ).fetchone()
        return Identity(**dict(member)) if member else None

    def revoke(self, token: str) -> None:
        with closing(get_conn()) as db, db:
            db.execute("DELETE FROM school_sessions WHERE digest=?", (_digest(token),))
            db.execute("DELETE FROM member_sessions WHERE digest=?", (_digest(token),))


def provision_member(role: Literal["student", "parent"], student_id: str, pin: SecretStr) -> None:
    from app import seed

    roster = seed.load_class()
    if not roster or student_id not in {s.id for s in roster.students}:
        raise ValueError("Öğrenci sınıf listesinde bulunamadı.")
    if role not in ("student", "parent") or not 6 <= len(pin.get_secret_value().strip()) <= 128:
        raise ValueError("Hesap türünü ve PIN uzunluğunu kontrol edin.")
    salt = secrets.token_bytes(16)
    with closing(get_conn()) as db, db:
        db.execute(
            "INSERT OR REPLACE INTO member_accounts VALUES(?,?,?,?)",
            (role, student_id, salt, _hash_pin(pin, salt)),
        )
        db.execute("DELETE FROM member_sessions WHERE role=? AND student_id=?", (role, student_id))


def auth_provider() -> AuthProvider:
    providers = {"demo": DemoAuthProvider}
    return providers[get_settings().AUTH_PROVIDER]()


def invite_member(role: Literal["student", "parent"], student_id: str) -> str:
    from app import seed

    roster = seed.load_class()
    if not roster or student_id not in {student.id for student in roster.students}:
        raise AppError("VALIDATION_ERROR", "Sınıf listesinden bir öğrenci seçin.", 422)
    token = secrets.token_urlsafe(18)
    with closing(get_conn()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        member = db.execute(
            "SELECT 1 FROM member_accounts WHERE role=? AND student_id=?", (role, student_id)
        ).fetchone()
        if member:
            raise ConflictError("Bu hesap zaten kayıtlı.")
        db.execute(
            "INSERT OR REPLACE INTO school_invites VALUES(?,?,?,?)",
            (_digest(token), role, student_id, int(time.time()) + 86400),
        )
    return token


def activate_invite(token: SecretStr, pin: SecretStr) -> tuple[str, str]:
    if len(pin.get_secret_value().strip()) < 6:
        raise AppError("VALIDATION_ERROR", "PIN en az 6 karakter olmalı.", 422)
    digest = _digest(token.get_secret_value().strip())
    with closing(get_conn()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        invite = db.execute(
            "SELECT role, student_id FROM school_invites WHERE digest=? AND expires>?",
            (digest, int(time.time())),
        ).fetchone()
        if not invite:
            raise AppError("INVALID_INVITE", "Davet geçersiz veya süresi dolmuş.", 400)
        role, student_id = invite
        salt = secrets.token_bytes(16)
        inserted = db.execute(
            "INSERT OR IGNORE INTO member_accounts VALUES(?,?,?,?)",
            (role, student_id, salt, _hash_pin(pin, salt)),
        )
        if not inserted.rowcount:
            raise ConflictError("Bu hesap zaten kayıtlı.")
        db.execute("DELETE FROM school_invites WHERE digest=?", (digest,))
    return role, student_id
