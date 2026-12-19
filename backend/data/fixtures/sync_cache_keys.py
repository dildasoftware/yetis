"""manifest.json kayıtlarından DemoAIProvider için <sha256>.json dosyalarını üretir.

T-08 (app.ai.provider) main'e birleştikten sonra çalıştırılır:
    cd backend
    python data/fixtures/sync_cache_keys.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

FIXTURES_DIR = Path(__file__).resolve().parent
BACKEND_DIR = FIXTURES_DIR.parents[1]

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


def main() -> int:
    try:
        from app.ai.provider import cache_key, render_prompt
    except ImportError as exc:
        print(
            "HATA: app.ai.provider bulunamadı. Önce T-08 dalı main'e birleşmelidir.",
            file=sys.stderr,
        )
        print(f"Ayrıntı: {exc}", file=sys.stderr)
        return 1

    manifest_path = FIXTURES_DIR / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    records = manifest.get("records", [])

    written = 0
    skipped = 0

    for entry in records:
        variables = entry.get("prompt_variables")
        if not variables:
            skipped += 1
            continue

        task = entry["task"]
        prompt_name = entry["prompt_name"]
        source_file = FIXTURES_DIR / entry["file"]
        rendered = render_prompt(prompt_name, variables)
        key = cache_key(task, rendered)
        target = FIXTURES_DIR / f"{key}.json"
        target.write_text(source_file.read_text(encoding="utf-8"), encoding="utf-8")
        written += 1

    print(f"Tamamlandı: {written} hash dosyası üretildi, {skipped} kayıt atlandı.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
