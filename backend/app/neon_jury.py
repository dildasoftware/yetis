"""Bounded, six-hour synthetic visits. PostgreSQL is the durable source of truth.

One row lock covers a visitor request, including its SQLite commits. Separate
visitors do not share a lock or a working file. Responses leave the middleware
only after the PostgreSQL transaction commits.
"""

import hashlib
import secrets
import tempfile
from functools import lru_cache
from pathlib import Path

import psycopg
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.db import init_db, visitor_database
from app.errors import AppError
from app.jury import seed_jury_school
from app.jury_sessions import COOKIE, LIFETIME, MAX_VISITS

TABLE = "yetis_jury_visits_v1"
CAPACITY_LOCK = 694723108
MAX_BYTES = 1024 * 1024


@lru_cache(maxsize=1)
def initial_school(pin: str) -> bytes:
    with tempfile.TemporaryDirectory() as tmp:
        file = Path(tmp) / "seed.sqlite"
        marker = visitor_database.set(file)
        try:
            init_db()
            seed_jury_school(pin)
            return file.read_bytes()
        finally:
            visitor_database.reset(marker)


def error(status: int, code: str, message: str) -> JSONResponse:
    return JSONResponse(
        {"error": {"code": code, "message": message}}, status, headers={"Cache-Control": "no-store"}
    )


def digest(token: str) -> bytes:
    return hashlib.sha256(token.encode()).digest()


def enable_neon_jury(app: FastAPI, dsn: str, pin: str) -> None:
    if not get_settings().DEMO_MODE or get_settings().FEATURE_OFFLINE:
        raise ValueError("Neon jury storage requires synthetic online-only mode.")
    app.state.public_demo = True
    schema_ready = False

    async def reserve_live_package(limit: int) -> None:
        # Commit the shared quota before a long model call, including failed attempts.
        async with await psycopg.AsyncConnection.connect(
            dsn, connect_timeout=8, prepare_threshold=None
        ) as conn:
            cursor = await conn.execute(
                """INSERT INTO yetis_jury_ai_minute AS quota (id, minute, used)
                   VALUES (1, date_trunc('minute', now()), 1)
                   ON CONFLICT (id) DO UPDATE SET minute = EXCLUDED.minute,
                     used = CASE WHEN quota.minute < EXCLUDED.minute THEN 1 ELSE quota.used+1 END
                   WHERE quota.minute < EXCLUDED.minute OR quota.used < %s RETURNING used""",
                (limit,),
            )
            if not await cursor.fetchone():
                raise AppError(
                    "RATE_LIMIT", "Canlı paket sınırına ulaşıldı. Bir dakika bekleyin.", 429
                )

    app.state.reserve_live_package = reserve_live_package

    async def ensure_schema(conn):
        nonlocal schema_ready
        if not schema_ready:
            async with conn.transaction():
                await conn.execute("SELECT pg_advisory_xact_lock(%s)", (CAPACITY_LOCK,))
                await conn.execute(f"""CREATE TABLE IF NOT EXISTS {TABLE} (
                    id bytea PRIMARY KEY, expires timestamptz NOT NULL, school bytea NOT NULL
                )""")
                if get_settings().JURY_LIVE_PACKAGES:
                    await conn.execute("""CREATE TABLE IF NOT EXISTS yetis_jury_ai_minute (
                        id smallint PRIMARY KEY CHECK (id=1), minute timestamptz NOT NULL,
                        used integer NOT NULL)""")
            schema_ready = True

    @app.middleware("http")
    async def durable_visit(request: Request, call_next):
        route = request.url.path
        if not route.startswith("/api/v1/"):
            return await call_next(request)
        landing = route == "/api/v1/auth/session" and request.method == "GET"
        key = request.cookies.get(COOKIE, "")
        try:
            async with await psycopg.AsyncConnection.connect(
                dsn,
                connect_timeout=8,
                prepare_threshold=None,
                autocommit=True,
            ) as conn:
                await ensure_schema(conn)
                if route == "/api/v1/health":
                    await conn.execute(f"SELECT 1 FROM {TABLE} LIMIT 1")
                    return await call_next(request)
                async with conn.transaction():
                    cursor = await conn.execute(
                        f"SELECT school FROM {TABLE} WHERE id=%s AND expires>now() FOR UPDATE",
                        (digest(key),),
                    )
                    row = await cursor.fetchone()
                    fresh = row is None
                    if fresh:
                        if not landing:
                            return error(401, "AUTH_REQUIRED", "Demoya yeniden girin.")
                        await conn.execute("SELECT pg_advisory_xact_lock(%s)", (CAPACITY_LOCK,))
                        await conn.execute(f"DELETE FROM {TABLE} WHERE expires<=now()")
                        count = await (
                            await conn.execute(f"SELECT count(*) FROM {TABLE}")
                        ).fetchone()
                        if count[0] >= MAX_VISITS:
                            return error(503, "RATE_LIMIT", "Demo dolu.")
                        key = secrets.token_urlsafe(24)
                        data = initial_school(pin)
                        await conn.execute(
                            f"INSERT INTO {TABLE} VALUES (%s,now()+%s*interval '1 second',%s)",
                            (digest(key), LIFETIME, data),
                        )
                    else:
                        data = bytes(row[0])
                    with tempfile.TemporaryDirectory() as tmp:
                        file = Path(tmp) / "visit.sqlite"
                        file.write_bytes(data)
                        marker = visitor_database.set(file)
                        try:
                            response = await call_next(request)
                        finally:
                            visitor_database.reset(marker)
                        updated = file.read_bytes()
                    if len(updated) > MAX_BYTES:
                        return error(409, "CONFLICT", "Bu deneme oturumunun kayıt alanı doldu.")
                    if data != updated:
                        await conn.execute(
                            f"UPDATE {TABLE} SET school=%s WHERE id=%s", (updated, digest(key))
                        )
                response.headers["Cache-Control"] = "private, no-store"
                if fresh:
                    response.set_cookie(
                        COOKIE, key, httponly=True, secure=True, samesite="strict", max_age=LIFETIME
                    )
                return response
        except psycopg.Error:
            return error(503, "STORAGE_UNAVAILABLE", "Kayıt hizmetine şu anda ulaşılamıyor.")
