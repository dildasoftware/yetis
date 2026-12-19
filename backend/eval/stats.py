import math
from typing import Any

WILSON_Z_95 = 1.959963984540054


def wilson_ci95(
    successes: int,
    total: int,
    z: float = WILSON_Z_95,
) -> tuple[float, float]:
    """Binom oranı için %95 Wilson güven aralığını döndürür."""
    if total <= 0:
        return (0.0, 0.0)
    p = successes / total
    z2 = z * z
    denom = 1.0 + z2 / total
    center = (p + z2 / (2.0 * total)) / denom
    half = (z * math.sqrt((p * (1.0 - p) + z2 / (4.0 * total)) / total)) / denom
    return (round(max(0.0, center - half), 4), round(min(1.0, center + half), 4))


def rule_of_three_note(successes: int, total: int) -> str | None:
    """Sıfır hata veya sıfır yakalama gözlemlendiğinde üç kuralı (~3/n) notu üretir."""
    if total <= 0:
        return None
    upper = round(3.0 / total, 4)
    if successes == total:
        return (
            f"Sıfır kaçırma gözlendi; gerçek hata oranı üç kuralıyla en fazla ~{upper} (3/{total})."
        )
    if successes == 0:
        return f"Sıfır vaka gözlendi; gerçek oran üç kuralıyla en fazla ~{upper} (3/{total})."
    return None


def summarize_rate(
    count: int,
    total: int,
    *,
    count_key: str,
    rate_key: str,
) -> dict[str, Any]:
    """Oran, Wilson %95 güven aralığı ve varsa üç kuralı notunu tek sözlükte toplar."""
    rate = round(count / total, 4) if total > 0 else 0.0
    low, high = wilson_ci95(count, total)
    summary: dict[str, Any] = {
        "n": total,
        count_key: count,
        rate_key: rate,
        "ci95": [low, high],
    }
    note = rule_of_three_note(count, total)
    if note is not None:
        summary["note"] = note
    return summary
