"""Run against an isolated PostgreSQL test database. No Neon account needed."""

import asyncio
import os
import secrets

import httpx
import pytest

from app.config import get_settings
from app.errors import AppError
from app.main import create_app


@pytest.mark.skipif(not os.getenv("YETIS_TEST_POSTGRES"), reason="requires isolated PostgreSQL")
async def test_two_function_instances_preserve_visits_and_simultaneous_answers(monkeypatch):
    from app.neon_jury import enable_neon_jury

    pin = secrets.token_urlsafe(32)
    monkeypatch.setenv("DEMO_TEACHER_PIN", pin)
    monkeypatch.setenv("FEATURE_JOURNEY", "1")
    get_settings.cache_clear()

    def instance():
        app = create_app()
        enable_neon_jury(app, os.environ["YETIS_TEST_POSTGRES"], pin)
        return httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="https://jury.test"
        )

    async def enter(client):
        (await client.get("/api/v1/auth/session")).raise_for_status()
        login = await client.post(
            "/api/v1/auth/login", json={"role": "student", "student_id": "1", "pin": "1"}
        )
        login.raise_for_status()

    async def answer(client, question, choice):
        res = await client.post(
            "/api/v1/progress",
            json={
                "student_id": "S6A-01",
                "package_id": "PKG-2026-12-14-MON-2-6A",
                "question_id": question,
                "choice_index": choice,
                "channel": "app",
            },
        )
        res.raise_for_status()

    cards = "/api/v1/students/S6A-01/packages"
    async with instance() as first, instance() as other, instance() as next_worker:
        await asyncio.gather(enter(first), enter(other))
        next_worker.cookies.update(first.cookies)
        await asyncio.gather(answer(first, "Q1", 1), answer(next_worker, "Q2", 2))
        assert set((await next_worker.get(cards)).json()[0]["solved_question_ids"]) == {"Q1", "Q2"}
        assert (await other.get(cards)).json()[0]["solved_question_ids"] == []


@pytest.mark.skipif(not os.getenv("YETIS_TEST_POSTGRES"), reason="requires isolated PostgreSQL")
async def test_jury_live_quota_is_shared_between_functions(monkeypatch):
    from app.neon_jury import enable_neon_jury

    monkeypatch.setenv("JURY_LIVE_PACKAGES", "1")
    get_settings.cache_clear()
    pin = secrets.token_urlsafe(32)
    workers = [create_app(), create_app()]
    for worker in workers:
        enable_neon_jury(worker, os.environ["YETIS_TEST_POSTGRES"], pin)
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=worker), base_url="https://jury.test"
        ) as client:
            (await client.get("/api/v1/health")).raise_for_status()
    results = await asyncio.gather(
        *(worker.state.reserve_live_package(1) for worker in workers), return_exceptions=True
    )
    assert results.count(None) == 1
    assert (
        sum(isinstance(result, AppError) and result.http_status == 429 for result in results) == 1
    )
