"""Vercel entry point for the public, synthetic jury experience."""

import os
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

# The school remains synthetic even when a teacher enables live package generation.
pin = os.environ["JURY_SEED_PIN"]
if len(pin) < 24:
    raise RuntimeError("Configure a stable private JURY_SEED_PIN of at least 24 characters.")
os.environ.update(
    DEMO_MODE="1",
    DEMO_TEACHER_PIN=pin,
    RECORD_FIXTURES="0",
    DB_PATH=str(Path(tempfile.gettempdir()) / "yetis-jury-bootstrap.sqlite"),
    FEATURE_OFFLINE="0",
    FEATURE_JOURNEY="1",
    FEATURE_TTS="1",
    FEATURE_RETURN_PLAN="1",
    FEATURE_WARMUP="1",
    FEATURE_CONTENT_LINKS="1",
    FEATURE_MANUAL_ATTENDANCE="1",
    FEATURE_PARENT_ABSENCE_COUNT="1",
    FEATURE_LADDER="1",
)

from app.config import get_settings  # noqa: E402
from app.main import create_app  # noqa: E402
from app.neon_jury import enable_neon_jury  # noqa: E402

if get_settings().JURY_LIVE_PACKAGES and not get_settings().ai_ready:
    raise RuntimeError("Configure the Gemini models, server key and private teacher PIN.")
app = create_app()
enable_neon_jury(app, os.environ["DATABASE_URL"], pin)
