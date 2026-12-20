"""Run locally from backend with python -m app.jury (single process)."""

import os
import secrets
import tempfile
from pathlib import Path

import uvicorn
from pydantic import SecretStr


def main():
    pin = secrets.token_urlsafe(32)
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temp:
        root = Path(temp)
        os.environ.update(
            DEMO_MODE="1",
            DEMO_TEACHER_PIN=pin,
            DB_PATH=str(root / "bootstrap.sqlite"),
            FEATURE_OFFLINE="0",
            FEATURE_JOURNEY="1",
            FEATURE_RETURN_PLAN="1",
            FEATURE_TTS="1",
            LIVE_PIN="",
            AI_API_KEY="",
        )
        from app.jury_sessions import enable_jury_sessions
        from app.main import create_app
        from app.schemas.package import Package
        from app.services.notes import seed_notes_if_empty
        from app.services.packages import _save_package, approve
        from app.services.school_auth import provision_member

        def seed():
            seed_notes_if_empty()
            for role in ("student", "parent"):
                provision_member(role, "S6A-01", SecretStr(pin))
            fixture = Path(__file__).resolve().parents[2] / "docs/contracts/package_pass_v2.json"
            package = Package.model_validate_json(fixture.read_bytes())
            _save_package(package)
            approve(package.id, False)

        app = create_app()
        enable_jury_sessions(app, root / "visits", seed)
        app.state.public_demo = True
        hosted = bool(os.environ.get("PORT"))
        uvicorn.run(
            app,
            host="0.0.0.0" if hosted else "127.0.0.1",
            port=int(os.environ.get("PORT") or os.environ.get("JURY_PORT", "29622")),
        )


if __name__ == "__main__":
    main()
