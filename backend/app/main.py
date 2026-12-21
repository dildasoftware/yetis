from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from app.access import require_access
from app.config import BACKEND_DIR, get_settings
from app.db import init_db
from app.errors import register_error_handlers
from app.routers import (
    attendance,
    chatbot,
    dashboard,
    health,
    notes,
    packages,
    school,
    student,
    warmup,
)
from app.routers import eval as eval_router
from app.services.notes import seed_notes_if_empty

API_PREFIX = "/api/v1"


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    init_db()
    seed_notes_if_empty()
    yield


def mount_frontend(app: FastAPI, dist: Path) -> None:
    if not (dist / "index.html").is_file():
        return
    app.mount("/assets", StaticFiles(directory=dist / "assets"), name="assets")

    if (dist / "journey").is_dir():
        app.mount("/journey", StaticFiles(directory=dist / "journey"), name="journey")
    if (dist / "fenlab").is_dir():
        app.mount("/fenlab", StaticFiles(directory=dist / "fenlab", html=True), name="fenlab")
    if (dist / "matlab").is_dir():
        app.mount("/matlab", StaticFiles(directory=dist / "matlab", html=True), name="matlab")
    if (dist / "games").is_dir():
        app.mount("/games", StaticFiles(directory=dist / "games", html=True), name="games")

    @app.get("/{path:path}", include_in_schema=False)
    def frontend(path: str) -> FileResponse:
        if path == "student/sw.js":
            worker = dist / path
            if not worker.is_file():
                raise HTTPException(status_code=404)
            return FileResponse(
                worker, media_type="application/javascript", headers={"Cache-Control": "no-cache"}
            )
        if path == "favicon.svg":
            return FileResponse(dist / "favicon.svg")
        if path.split("/", 1)[0] == "api":
            raise HTTPException(status_code=404)
        return FileResponse(dist / "index.html", headers={"Cache-Control": "no-cache"})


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
    for module in (attendance, notes, packages, student, dashboard, warmup, eval_router, chatbot):
        app.include_router(module.router, prefix=API_PREFIX, dependencies=[Depends(require_access)])
    mount_frontend(app, BACKEND_DIR.parent / "frontend" / "dist")
    return app


app = create_app()
