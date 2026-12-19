"""Reserve each approved delivery once. The current providers never use a network."""

import json
import time
from contextlib import closing
from typing import Literal, Protocol

from pydantic import BaseModel, SecretStr

from app.config import get_settings
from app.db import get_conn
from app.errors import AppError, ConflictError, NotFoundError, ValidationFailedError
from app.services import distribution, packages
from app.services.attendance import AttendanceSource
from app.services.parent_templates import FORBIDDEN_WORDS, MAX_PARENT_MESSAGE_CHARS


class DeliveryResult(BaseModel):
    status: Literal["recorded", "sent"]


class SmsSender(Protocol):
    def send(self, to: SecretStr, text: str) -> DeliveryResult: ...


class MockSmsSender:
    def send(self, to: SecretStr, text: str) -> DeliveryResult:
        # dispatch persists the approved text and returned status, never the address.
        return DeliveryResult(status="recorded")


class NotDispatched(AppError):
    """Adapter guarantees no provider accepted the message."""


class HttpSmsSender:
    def __init__(self, api_key: SecretStr, sender_id: SecretStr):
        self._api_key = api_key
        self._sender_id = sender_id

    def send(self, to: SecretStr, text: str) -> DeliveryResult:
        raise NotDispatched("SMS_UNAVAILABLE", "HTTP SMS sağlayıcısı henüz bağlı değil.", 503)


def sms_sender() -> SmsSender:
    cfg = get_settings()
    if cfg.SMS_PROVIDER == "http":
        return HttpSmsSender(cfg.SMS_API_KEY, cfg.SMS_SENDER_ID)
    return MockSmsSender()


def _destination(student_id: str) -> SecretStr:
    cfg = get_settings()
    try:
        recipients = json.loads(cfg.SMS_RECIPIENTS.get_secret_value() or "{}")
        value = recipients.get(student_id)
    except (ValueError, AttributeError):
        raise AppError("SMS_CONFIG", "SMS alıcı ayarları geçersiz.", 503) from None
    if isinstance(value, str) and value.strip():
        return SecretStr(value.strip())
    if cfg.SMS_PROVIDER != "mock":
        raise AppError("SMS_UNAVAILABLE", "Alıcı adresi tanımlanmamış.", 503)
    return SecretStr("")  # No phone is needed to record a local preview.


def dispatch(package_id: str, student_id: str, sender: SmsSender) -> dict[str, str]:
    pkg = packages.get(package_id)
    if pkg.status != "approved":
        raise ConflictError("Önce öğretmen paketi onaylamalı.")
    if student_id not in AttendanceSource().absent_ids_for_slot(pkg.slot_id, pkg.date):
        raise NotFoundError("Bu derse ait veli kaydı bulunamadı.")
    text = distribution.parent_message(package_id, student_id).text
    if len(text) > MAX_PARENT_MESSAGE_CHARS or any(w in text.casefold() for w in FORBIDDEN_WORDS):
        raise ValidationFailedError("Mesaj içerik kontrolünü geçemedi.")
    recipient = _destination(student_id)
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
            "SELECT status,text FROM sms_outbox WHERE package_id=? AND student_id=?",
            (package_id, student_id),
        ).fetchone()
        if prior:
            return dict(prior)
        count = db.execute(
            "SELECT count(*) FROM sms_outbox WHERE created>?", (now - 60,)
        ).fetchone()[0]
        if count >= get_settings().SMS_RATE_PER_MIN:
            raise AppError("RATE_LIMIT", "SMS kayıt sınırına ulaşıldı. Bir dakika bekleyin.", 429)
        db.execute(
            "INSERT INTO sms_outbox VALUES(?,?,?,?,?)",
            (package_id, student_id, text, "pending", now),
        )
    try:
        result = sender.send(recipient, text)
    except NotDispatched:
        with closing(get_conn()) as db, db:
            db.execute(
                "DELETE FROM sms_outbox WHERE package_id=? AND student_id=? AND status='pending'",
                (package_id, student_id),
            )
        raise
    with closing(get_conn()) as db, db:
        db.execute(
            "UPDATE sms_outbox SET status=? WHERE package_id=? AND student_id=?",
            (result.status, package_id, student_id),
        )
    return {"status": result.status, "text": text}
