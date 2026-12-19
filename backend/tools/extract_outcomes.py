"""Yerel MEB Türkiye Yüzyılı Maarif Modeli PDF'lerinden kazanım taslağı çıkarır.

İnternete istek atmaz; yalnızca yereldeki PDF dosyasını pdfplumber ile okuyup
MAT.6.* ve FB.6.* kodlarını, kazanım metinlerini ve süreç bileşenlerini
outcomes_draft.json biçiminde dışa aktarır.
"""

from __future__ import annotations

import argparse
import json
import re
from pathlib import Path
from typing import Any

import pdfplumber

OUTCOME_CODE_RE = re.compile(r"^((?:MAT|FB)\.6\.\d+\.\d+)\.?\s*(.*)$")
COMPONENT_RE = re.compile(r"^([a-zçğıöşü]\)\s+.+)$")
PAGE_NUMBER_RE = re.compile(r"^\d+$")


def normalize_whitespace(text: str) -> str:
    """Ardışık boşlukları tek boşluğa indirger."""
    return re.sub(r"\s+", " ", text).strip()


def finalize_outcome(current: dict[str, Any]) -> dict[str, Any]:
    """Biriken kazanım kaydındaki metin ve bileşenleri temizler."""
    return {
        "id": current["id"],
        "text": normalize_whitespace(current["text"]),
        "components": [normalize_whitespace(item) for item in current["components"]],
        "source_page": current["source_page"],
    }


def parse_page_lines(
    lines: list[str],
    page_number: int,
    current: dict[str, Any] | None,
    outcomes: list[dict[str, Any]],
) -> dict[str, Any] | None:
    """Tek bir PDF sayfasının satırlarından kazanım ve süreç bileşenlerini ayıklar."""
    for raw_line in lines:
        line = normalize_whitespace(raw_line)
        if not line or PAGE_NUMBER_RE.match(line):
            continue

        code_match = OUTCOME_CODE_RE.match(line)
        if code_match:
            if current is not None:
                outcomes.append(finalize_outcome(current))
            current = {
                "id": code_match.group(1),
                "text": code_match.group(2),
                "components": [],
                "source_page": page_number,
            }
            continue

        if current is None:
            continue

        comp_match = COMPONENT_RE.match(line)
        if comp_match:
            current["components"].append(comp_match.group(1))
        elif current["components"]:
            current["components"][-1] = f"{current['components'][-1]} {line}"
        else:
            current["text"] = f"{current['text']} {line}".strip()

    return current


def extract_outcomes_from_pdf(pdf_path: Path) -> list[dict[str, Any]]:
    """Yerel PDF dosyasından MAT.6.* ve FB.6.* kazanımlarını çıkarır."""
    outcomes: list[dict[str, Any]] = []
    current: dict[str, Any] | None = None

    with pdfplumber.open(pdf_path) as pdf:
        for page_index, page in enumerate(pdf.pages, start=1):
            page_text = page.extract_text() or ""
            lines = page_text.splitlines()
            current = parse_page_lines(lines, page_index, current, outcomes)

    if current is not None:
        outcomes.append(finalize_outcome(current))

    return outcomes


def build_arg_parser() -> argparse.ArgumentParser:
    """Komut satırı argüman ayrıştırıcısını oluşturur."""
    parser = argparse.ArgumentParser(
        description="Yerel MEB PDF dosyasından MAT.6./FB.6. kazanım taslağı çıkarır.",
    )
    parser.add_argument(
        "pdf_path",
        type=Path,
        help="Okunacak yerel PDF dosyasının yolu.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("outcomes_draft.json"),
        help="Üretilecek taslak JSON dosyasının yolu (varsayılan: outcomes_draft.json).",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    """CLI giriş noktası."""
    args = build_arg_parser().parse_args(argv)
    if not args.pdf_path.is_file():
        raise FileNotFoundError(f"PDF dosyası bulunamadı: {args.pdf_path}")

    outcomes = extract_outcomes_from_pdf(args.pdf_path)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(outcomes, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"{len(outcomes)} kazanım taslağı yazıldı: {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
