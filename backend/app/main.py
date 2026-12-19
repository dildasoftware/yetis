from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.db import init_db
from app.errors import register_error_handlers
from app.routers import attendance, dashboard, health, notes, packages, school, student, warmup
from app.routers import eval as eval_router
from app.services.notes import seed_notes_if_empty

API_PREFIX = "/api/v1"


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    init_db()
    seed_notes_if_empty()
    yield


def create_app() -> FastAPI:
    app = FastAPI(title="Yetiş", version="0.1.0", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_settings().CORS_ORIGINS,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    app.include_router(school.router, prefix=API_PREFIX)
    app.include_router(health.router, prefix=API_PREFIX)
    app.include_router(attendance.router, prefix=API_PREFIX)
    app.include_router(notes.router, prefix=API_PREFIX)
    app.include_router(packages.router, prefix=API_PREFIX)
    app.include_router(student.router, prefix=API_PREFIX)
    app.include_router(dashboard.router, prefix=API_PREFIX)
    app.include_router(warmup.router, prefix=API_PREFIX)
    app.include_router(eval_router.router, prefix=API_PREFIX)
    return app


app = create_app()
