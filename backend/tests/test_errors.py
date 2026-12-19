from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.errors import ConflictError, NotFoundError, register_error_handlers


def test_unknown_path_returns_error_envelope(client):
    response = client.get("/api/v1/does-not-exist")
    assert response.status_code == 404
    error = response.json()["error"]
    assert error["code"] == "NOT_FOUND"
    assert isinstance(error["message"], str)
    assert error["details"] == {}


class _Body(BaseModel):
    count: int


def _app_with_probe_routes() -> FastAPI:
    app = FastAPI()
    register_error_handlers(app)

    @app.post("/probe")
    def probe(body: _Body) -> dict[str, int]:
        return {"count": body.count}

    @app.get("/conflict")
    def conflict() -> None:
        raise ConflictError("Onaylanmış paket düzenlenemez.")

    @app.get("/missing")
    def missing() -> None:
        raise NotFoundError("Paket bulunamadı.", {"id": "PKG-X"})

    return app


def test_invalid_body_returns_validation_envelope():
    client = TestClient(_app_with_probe_routes())
    response = client.post("/probe", json={"count": "abc"})
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "VALIDATION_ERROR"
    assert error["details"]["errors"][0]["loc"] == ["body", "count"]


def test_app_errors_use_their_status_and_details():
    client = TestClient(_app_with_probe_routes())
    conflict = client.get("/conflict")
    assert conflict.status_code == 409
    assert conflict.json()["error"]["code"] == "CONFLICT"
    missing = client.get("/missing")
    assert missing.status_code == 404
    assert missing.json()["error"]["details"] == {"id": "PKG-X"}


def test_wrong_method_keeps_envelope(client):
    response = client.post("/api/v1/health")
    assert response.status_code == 405
    assert response.json()["error"]["code"] == "VALIDATION_ERROR"
