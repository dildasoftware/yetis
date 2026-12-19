import json
from typing import Any

from fastapi import APIRouter

from app.config import BACKEND_DIR

router = APIRouter(tags=["eval"])

RESULTS_PATH = BACKEND_DIR / "eval" / "results.json"


@router.get("/eval/summary")
def read_eval_summary() -> dict[str, Any]:
    if not RESULTS_PATH.is_file():
        return {"available": False}
    return json.loads(RESULTS_PATH.read_text(encoding="utf-8"))
