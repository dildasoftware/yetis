"""Opt-in, single-process jury preview with one synthetic database per browser."""

import secrets
import shutil
import time
from collections.abc import Callable
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.db import init_db, visitor_database

COOKIE = "yetis_jury_visit"
LIFETIME = 6 * 3600
MAX_VISITS = 256


def enable_jury_sessions(app: FastAPI, directory: Path, seed: Callable[[], None]) -> None:
    """Call before startup, with a fresh directory and only synthetic seed data."""
    settings = get_settings()
    if not settings.DEMO_MODE or settings.FEATURE_OFFLINE:
        raise ValueError("Jury preview requires demo mode and online-only storage.")
    directory.mkdir(exist_ok=False)
    template = directory / "seed.sqlite"
    marker = visitor_database.set(template)
    try:
        init_db()
        seed()
    finally:
        visitor_database.reset(marker)
    visits: dict[str, float] = {}
    inflight: dict[str, int] = {}

    @app.middleware("http")
    async def select_visit(request: Request, call_next):
        route = request.url.path
        api = route.startswith("/api/")
        landing = request.method == "GET" and (
            route == "/api/v1/auth/session"
            or (not api and "text/html" in request.headers.get("accept", ""))
        )
        if not api and not landing:
            return await call_next(request)
        if route == "/api/v1/health":
            return await call_next(request)
        now = time.monotonic()
        key = request.cookies.get(COOKIE, "")
        fresh = key not in visits or visits[key] <= now
        if fresh:
            if not landing:
                return JSONResponse(
                    {"error": {"code": "AUTH_REQUIRED", "message": "Demoya yeniden girin."}}, 401
                )
            for old, expiry in list(visits.items()):
                if expiry <= now and old not in inflight:
                    (directory / old).unlink(missing_ok=True)
                    del visits[old]
            if len(visits) >= MAX_VISITS:
                return JSONResponse({"error": {"code": "RATE_LIMIT", "message": "Demo dolu."}}, 503)
            key = secrets.token_urlsafe(24)
            shutil.copyfile(template, directory / key)
            visits[key] = now + LIFETIME
        marker = visitor_database.set(directory / key)
        inflight[key] = inflight.get(key, 0) + 1
        try:
            response = await call_next(request)
            response.headers["Cache-Control"] = "no-store"
            if fresh:
                response.set_cookie(
                    COOKIE,
                    key,
                    httponly=True,
                    samesite="strict",
                    secure=request.url.scheme == "https",
                    max_age=LIFETIME,
                )
            return response
        finally:
            visitor_database.reset(marker)
            inflight[key] -= 1
            if not inflight[key]:
                del inflight[key]
