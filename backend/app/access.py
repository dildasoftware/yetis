"""School API access. Each family or student session belongs to one roster entry."""

from fastapi import Request, Response

from app.errors import AppError
from app.routers.school import COOKIE, Auth, _same_origin
from app.services.progress import student_packages


async def require_access(request: Request, response: Response, auth: Auth) -> None:
    identity = auth.verify(request.cookies.get(COOKIE, ""))
    if not identity:
        raise AppError("AUTH_REQUIRED", "Önce Yetiş hesabınıza girin.", 401)
    response.headers["Cache-Control"] = "private, no-store"
    request.state.identity = identity
    if request.method not in {"GET", "HEAD"}:
        _same_origin(request)
    if identity.role == "teacher":
        return
    sid = identity.student_id
    name = request.scope["route"].name
    if name == "read_student_packages" and request.path_params["student_id"] == sid:
        return
    if name == "read_parent_message" and identity.role == "parent":
        if request.query_params.get("student_id") == sid and _assigned(
            sid, request.path_params["package_id"]
        ):
            return
    if name == "acknowledge_parent_message" and identity.role == "parent":
        if _assigned(sid, request.path_params["package_id"]):
            return
    if (
        name in {"read_family_overview", "read_family_messages", "create_family_message"}
        and identity.role == "parent"
        and request.path_params["student_id"] == sid
    ):
        return
    if identity.role == "student":
        if name == "science_chat":
            return
        if name == "read_return_plan" and request.path_params["student_id"] == sid:
            return
        if name in {"read_class", "read_missed", "read_content_links"}:
            return
        if name == "read_package" and _assigned(sid, request.path_params["package_id"]):
            return
        if name == "post_progress":
            body = await request.json()
            if (
                isinstance(body, dict)
                and body.get("student_id") == sid
                and _assigned(sid, body.get("package_id"))
            ):
                return
    raise AppError("FORBIDDEN", "Bu işlem için erişim yetkiniz yok.", 403)


def _assigned(student_id: str, package_id: str) -> bool:
    return any(card.package_id == package_id for card in student_packages(student_id))
