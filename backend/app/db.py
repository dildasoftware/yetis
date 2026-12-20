import sqlite3
from contextvars import ContextVar
from pathlib import Path

from app.config import get_settings

visitor_database: ContextVar[Path | None] = ContextVar("visitor_database", default=None)

SCHEMA = """
CREATE TABLE IF NOT EXISTS seed_history (name TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS demo_teacher (
    id INTEGER PRIMARY KEY CHECK(id=1), salt BLOB NOT NULL, verifier BLOB NOT NULL
);
CREATE TABLE IF NOT EXISTS login_failures (at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS school_sessions (digest BLOB PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS member_accounts (
    role TEXT NOT NULL, student_id TEXT NOT NULL, salt BLOB NOT NULL, verifier BLOB NOT NULL,
    PRIMARY KEY(role, student_id)
);
CREATE TABLE IF NOT EXISTS member_sessions (
    digest BLOB PRIMARY KEY, expires INTEGER NOT NULL, role TEXT NOT NULL, student_id TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS school_invites (
    digest BLOB NOT NULL UNIQUE, role TEXT NOT NULL, student_id TEXT NOT NULL,
    expires INTEGER NOT NULL, PRIMARY KEY(role, student_id)
);
CREATE TABLE IF NOT EXISTS sms_outbox (
    package_id TEXT NOT NULL, student_id TEXT NOT NULL, text TEXT NOT NULL,
    status TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(package_id,student_id)
);
CREATE TABLE IF NOT EXISTS family_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL,
    package_id TEXT,
    sender_role TEXT NOT NULL,
    body TEXT NOT NULL,
    created INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS notes (
    slot_id TEXT, date TEXT, text TEXT, author_id TEXT, created_at TEXT,
    PRIMARY KEY (slot_id, date)
);
CREATE TABLE IF NOT EXISTS packages (
    id TEXT PRIMARY KEY, slot_id TEXT, date TEXT, status TEXT, version INTEGER, body TEXT,
    approved_at TEXT, acknowledged_warnings INTEGER DEFAULT 0, reject_reason TEXT
);
CREATE TABLE IF NOT EXISTS progress (
    student_id TEXT, package_id TEXT, state TEXT, attempts TEXT, stuck_on TEXT, channel TEXT,
    opened_at TEXT, updated_at TEXT,
    PRIMARY KEY (student_id, package_id)
);
CREATE TABLE IF NOT EXISTS progress_receipts (
    student_id TEXT NOT NULL, submission_id TEXT NOT NULL,
    request TEXT NOT NULL, response TEXT NOT NULL,
    PRIMARY KEY(student_id, submission_id)
);
CREATE TABLE IF NOT EXISTS attendance_manual (
    date TEXT, slot_id TEXT, student_id TEXT, source TEXT,
    PRIMARY KEY (date, slot_id, student_id)
);
CREATE TABLE IF NOT EXISTS ai_cache (
    key TEXT PRIMARY KEY, task TEXT, response TEXT, created_at TEXT
);
"""


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(visitor_database.get() or get_settings().DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    conn = get_conn()
    try:
        conn.executescript(SCHEMA)
        conn.commit()
    finally:
        conn.close()
