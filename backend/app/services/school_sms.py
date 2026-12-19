import sqlite3
import time
from contextlib import closing
from typing import Literal, Protocol

from pydantic import BaseModel

from app.config import get_settings
from app.db import get_conn
from app.errors import AppError, ConflictError, NotFoundError, ValidationFailedError
from app.services import distribution, packages
from app.services.attendance import AttendanceSource
from app.services.parent_templates import FORBIDDEN_WORDS, MAX_PARENT_MESSAGE_CHARS


class Delivery(BaseModel):
    package_id: str
    student_id: str
    text: str
    created: int
    status: Literal["simulated"] = "simulated"


class SendResult(Delivery):
    duplicate: bool = False


class SmsSender(Protocol):
    def send(self, db: sqlite3.Connection, delivery: Delivery) -> None: ...


class MockSmsSender:
    def send(self, db: sqlite3.Connection, delivery: Delivery) -> None:
        db.execute(
            "INSERT INTO sms_outbox(package_id,student_id,text,status,created) VALUES(?,?,?,?,?)",
            (
                delivery.package_id,
                delivery.student_id,
                delivery.text,
                delivery.status,
                delivery.created,
            ),
        )


def sms_sender() -> SmsSender:
    return MockSmsSender()


def history() -> list[Delivery]:
    with closing(get_conn()) as db:
        rows = db.execute(
            "SELECT package_id,student_id,text,created FROM sms_outbox "
            "WHERE status IN ('recorded','simulated') ORDER BY created DESC, rowid DESC"
        ).fetchall()
    return [Delivery(**dict(row)) for row in rows]


def dispatch(package_id: str, student_id: str, sender: SmsSender) -> SendResult:
    pkg = packages.get(package_id)
    if pkg.status != "approved":
        raise ConflictError("Önce öğretmen paketi onaylamalı.")
    if student_id not in AttendanceSource().absent_ids_for_slot(pkg.slot_id, pkg.date):
        raise NotFoundError("Bu derse ait veli kaydı bulunamadı.")
    text = distribution.parent_message(package_id, student_id).text
    if len(text) > MAX_PARENT_MESSAGE_CHARS or any(w in text.casefold() for w in FORBIDDEN_WORDS):
        raise ValidationFailedError("Mesaj içerik kontrolünü geçemedi.")
    now = int(time.time())
    with closing(get_conn()) as db, db:
        db.execute("BEGIN IMMEDIATE")
        # Re-check inside the same write transaction that reserves the delivery.
        current = db.execute(
            "SELECT status,version FROM packages WHERE id=?", (package_id,)
        ).fetchone()
        if not current or current["status"] != "approved" or current["version"] != pkg.version:
            raise ConflictError("Paket değişti. Yeniden inceleyin.")
        prior = db.execute(
            "SELECT status,text,created FROM sms_outbox WHERE package_id=? AND student_id=?",
            (package_id, student_id),
        ).fetchone()
        if prior:
            if prior["status"] not in {"recorded", "simulated"}:
                raise ConflictError("Bu ders için daha önce bir işlem başlatıldı.")
            return SendResult(
                package_id=package_id,
                student_id=student_id,
                text=prior["text"],
                created=prior["created"],
                duplicate=True,
            )
        count = db.execute(
            "SELECT count(*) FROM sms_outbox WHERE created>?", (now - 60,)
        ).fetchone()[0]
        if count >= get_settings().SMS_RATE_PER_MIN:
            raise AppError("RATE_LIMIT", "SMS kayıt sınırına ulaşıldı. Bir dakika bekleyin.", 429)
        delivery = SendResult(package_id=package_id, student_id=student_id, text=text, created=now)
        sender.send(db, delivery)
        return delivery
