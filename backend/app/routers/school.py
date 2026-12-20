from typing import Annotated, Literal

from fastapi import APIRouter, Depends, Request, Response
from pydantic import BaseModel, ConfigDict, Field, SecretStr

from app.config import get_settings
from app.db import visitor_database
from app.errors import AppError
from app.services.school_auth import (
    SESSION_SECONDS,
    AuthProvider,
    Role,
    activate_invite,
    auth_provider,
    can_enroll,
    enroll,
    invite_member,
)
from app.services.school_sms import Delivery, SmsSender, dispatch, history, sms_sender

router = APIRouter(tags=["school"])
COOKIE = "yetis_school"
SESSION_PATH = "/api/v1"
LOOPBACK = {"localhost", "127.0.0.1", "::1"}
Auth = Annotated[AuthProvider, Depends(auth_provider)]


class Credentials(BaseModel):
    model_config = ConfigDict(extra="forbid")
    pin: SecretStr = Field(min_length=6, max_length=128)


class Recipient(BaseModel):
    model_config = ConfigDict(extra="forbid")
    student_id: str = Field(min_length=1, max_length=80)


class Login(Credentials):
    pin: SecretStr = Field(min_length=1, max_length=128)
    role: Role = "teacher"
    student_id: str = Field(default="", max_length=80)


class InviteRecipient(Recipient):
    role: Literal["student", "parent"]


class Registration(Credentials):
    invite: SecretStr = Field(min_length=1, max_length=128)
    demo_role: Literal["student", "parent"] | None = None


def public_demo(request: Request) -> bool:
    return bool(
        getattr(request.app.state, "public_demo", False)
        and get_settings().DEMO_MODE
        and visitor_database.get() is not None
    )


def _allows_credentials(request: Request) -> bool:
    return request.url.scheme == "https" or _local(request)


def _registration_origin(request: Request) -> None:
    _same_origin(request)
    if not _allows_credentials(request):
        raise AppError("AUTH_REQUIRED", "Kayıt için güvenli bağlantı gerekir.", 403)


@router.post("/auth/invites", status_code=201)
def create_invite(body: InviteRecipient, request: Request, response: Response, auth: Auth):
    _registration_origin(request)
    identity = auth.verify(request.cookies.get(COOKIE, ""))
    if not identity or identity.role != "teacher":
        raise AppError("AUTH_REQUIRED", "Öğretmen girişi gerekiyor.", 401)
    response.headers["Cache-Control"] = "no-store"
    return {"invite": invite_member(body.role, body.student_id)}


@router.post("/auth/register", status_code=201)
def register(body: Registration, request: Request, response: Response):
    _registration_origin(request)
    invite = body.invite
    if public_demo(request) and body.demo_role and invite.get_secret_value() == "1":
        # The visitor's second synthetic student remains available for a personal demo PIN.
        invite = SecretStr(invite_member(body.demo_role, "S6A-02"))
    role, student_id = activate_invite(invite, body.pin)
    response.headers["Cache-Control"] = "no-store"
    return {"role": role, "student_id": student_id}


def _same_origin(request: Request) -> None:
    origin = request.headers.get("origin")
    if origin and origin != str(request.base_url).rstrip("/"):
        # Local Vite uses a same-origin API proxy, which may rewrite Host.
        if not (_local(request) and origin in get_settings().CORS_ORIGINS):
            raise AppError("AUTH_REQUIRED", "İstek kaynağı doğrulanamadı.", 403)


def _local(request: Request) -> bool:
    return bool(
        request.client and request.client.host in LOOPBACK and request.url.hostname in LOOPBACK
    )


@router.get("/auth/session")
def session(request: Request, response: Response, auth: Auth):
    response.headers["Cache-Control"] = "no-store"
    identity = auth.verify(request.cookies.get(COOKIE, ""))
    return {
        "role": identity.role if identity else None,
        "student_id": identity.student_id if identity else None,
        "setup": _local(request) and can_enroll(),
        **({"secure_entry_required": True} if not _allows_credentials(request) else {}),
        **(
            {"quick_demo": True, "demo_registration": True}
            if public_demo(request) and _allows_credentials(request)
            else {}
        ),
        **(
            {"offline_until": identity.expires}
            if identity and identity.role == "student" and get_settings().FEATURE_OFFLINE
            else {}
        ),
    }


@router.post("/auth/setup", status_code=204)
def setup(request: Request, body: Credentials):
    _same_origin(request)
    if not _local(request) or not can_enroll():
        raise AppError("AUTH_REQUIRED", "PIN kurulumu yalnız yerel demo için kullanılabilir.", 403)
    if not body.pin.get_secret_value().strip():
        raise AppError("VALIDATION_ERROR", "Boş PIN kullanılamaz.", 422)
    enroll(body.pin)


@router.post("/auth/login")
def login(request: Request, response: Response, body: Login, auth: Auth):
    _same_origin(request)
    if not _allows_credentials(request):
        raise AppError("AUTH_REQUIRED", "Yetiş girişi için güvenli bağlantı gerekir.", 403)
    pin, student_id = body.pin, body.student_id
    if (
        public_demo(request)
        and pin.get_secret_value() == "1"
        and (
            (body.role == "teacher" and not student_id)
            or (body.role != "teacher" and student_id in {"1", "S6A-01"})
        )
    ):
        pin = get_settings().DEMO_TEACHER_PIN
        student_id = "" if body.role == "teacher" else "S6A-01"
    elif len(pin.get_secret_value()) < 6:
        raise AppError("AUTH_REQUIRED", "Giriş bilgileri doğrulanamadı.", 401)
    token = auth.login(pin, body.role, student_id)
    auth.revoke(request.cookies.get(COOKIE, ""))
    response.set_cookie(
        COOKIE,
        token,
        max_age=SESSION_SECONDS,
        httponly=True,
        secure=request.url.scheme == "https",
        samesite="strict",
        path=SESSION_PATH,
    )
    response.headers["Cache-Control"] = "no-store"
    return {"role": body.role, "student_id": student_id if body.role != "teacher" else None}


@router.post("/auth/logout", status_code=204)
def logout(request: Request, response: Response, auth: Auth):
    _same_origin(request)
    auth.revoke(request.cookies.get(COOKIE, ""))
    response.delete_cookie(COOKIE, path=SESSION_PATH)


@router.post("/packages/{package_id}/sms")
def send_sms(
    package_id: str,
    body: Recipient,
    request: Request,
    auth: Auth,
    sender: Annotated[SmsSender, Depends(sms_sender)],
):
    _same_origin(request)
    identity = auth.verify(request.cookies.get(COOKIE, ""))
    if not identity or identity.role != "teacher":
        raise AppError("AUTH_REQUIRED", "Öğretmen girişi gerekiyor.", 401)
    return dispatch(package_id, body.student_id, sender)


@router.get("/sms/outbox", response_model=list[Delivery])
def sms_history(request: Request, response: Response, auth: Auth):
    identity = auth.verify(request.cookies.get(COOKIE, ""))
    if not identity or identity.role != "teacher":
        raise AppError("AUTH_REQUIRED", "Öğretmen girişi gerekiyor.", 401)
    response.headers["Cache-Control"] = "no-store"
    return history()
