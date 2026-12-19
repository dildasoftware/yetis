from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class AppError(Exception):
    """Uygulama hatası; hata zarfına (`{"error": {...}}`) çevrilir."""

    def __init__(
        self,
        code: str,
        message: str,
        http_status: int,
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.http_status = http_status
        self.details = details or {}


class ValidationFailedError(AppError):
    def __init__(self, message: str = "İstek geçersiz.", details: dict[str, Any] | None = None):
        super().__init__("VALIDATION_ERROR", message, 422, details)


class NotFoundError(AppError):
    def __init__(self, message: str = "Kayıt bulunamadı.", details: dict[str, Any] | None = None):
        super().__init__("NOT_FOUND", message, 404, details)


class ConflictError(AppError):
    def __init__(self, message: str, details: dict[str, Any] | None = None):
        super().__init__("CONFLICT", message, 409, details)


def error_response(error: AppError) -> JSONResponse:
    body = {"error": {"code": error.code, "message": error.message, "details": error.details}}
    return JSONResponse(status_code=error.http_status, content=body)


async def _handle_app_error(_: Request, exc: AppError) -> JSONResponse:
    return error_response(exc)


async def _handle_request_validation(_: Request, exc: RequestValidationError) -> JSONResponse:
    # FastAPI'nin ham hata listesi serileştirilemeyen nesneler içerebilir; yalnız güvenli alanlar.
    issues = [
        {"loc": [str(part) for part in err["loc"]], "message": err["msg"], "type": err["type"]}
        for err in exc.errors()
    ]
    return error_response(ValidationFailedError(details={"errors": issues}))


async def _handle_http_exception(_: Request, exc: StarletteHTTPException) -> JSONResponse:
    if exc.status_code == 404:
        return error_response(NotFoundError("Adres bulunamadı."))
    # Sözleşmede 404 dışındaki yönlendirme hataları (ör. 405) için kod yok; en yakın kod kullanılır.
    return error_response(
        AppError("VALIDATION_ERROR", "İstek geçersiz.", exc.status_code, {"reason": exc.detail})
    )


def register_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(AppError, _handle_app_error)
    app.add_exception_handler(RequestValidationError, _handle_request_validation)
    app.add_exception_handler(StarletteHTTPException, _handle_http_exception)
