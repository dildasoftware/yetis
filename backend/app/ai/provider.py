import hashlib
from pathlib import Path
from typing import Protocol, TypeVar

from pydantic import BaseModel

from app.config import BACKEND_DIR, Settings, get_settings

T = TypeVar("T", bound=BaseModel)

PROMPTS_DIR = Path(__file__).resolve().parent / "prompts"
FIXTURES_DIR = BACKEND_DIR / "data" / "fixtures"

PROMPT_PLACEHOLDERS: dict[str, tuple[str, ...]] = {
    "match_outcome": ("grade", "subject", "note_text", "outcomes_json"),
    "generate_package": ("grade", "subject", "outcome_text", "note_text", "reading_level"),
    "topic_check": ("outcome_text", "summary", "questions_json"),
    "solve_question": ("grade", "subject", "question_text", "choices_json"),
    "science_chat": ("question", "context_text"),
}


class AIProvider(Protocol):
    async def complete_json(
        self,
        task: str,
        prompt_name: str,
        variables: dict[str, str],
        schema: type[T],
    ) -> T: ...


def render_prompt(prompt_name: str, variables: dict[str, str]) -> str:
    """Bilinen istem şablonunu yalnız izinli yer tutucularla doldurur."""
    if prompt_name not in PROMPT_PLACEHOLDERS:
        raise ValueError(f"Bilinmeyen istem şablonu: {prompt_name}")

    allowed = set(PROMPT_PLACEHOLDERS[prompt_name])
    unknown = set(variables) - allowed
    if unknown:
        raise ValueError(f"Bilinmeyen yer tutucular: {', '.join(sorted(unknown))}")

    missing = allowed - set(variables)
    if missing:
        raise ValueError(f"Eksik yer tutucular: {', '.join(sorted(missing))}")

    template_path = PROMPTS_DIR / f"{prompt_name}.md"
    rendered = template_path.read_text(encoding="utf-8")
    # JSON örnekleri süslü parantez içerdiği için str.format yerine str.replace kullanılır.
    for key in PROMPT_PLACEHOLDERS[prompt_name]:
        rendered = rendered.replace(f"{{{key}}}", str(variables[key]))
    return rendered


def cache_key(task: str, prompt: str) -> str:
    """Önbellek ve fixture dosya adı için deterministik SHA-256 anahtarı."""
    payload = f"{task}\n{prompt}".encode()
    return hashlib.sha256(payload).hexdigest()


def get_provider(settings: Settings | None = None) -> AIProvider:
    """Ayarlara göre demo veya canlı yapay zekâ sağlayıcısını döndürür."""
    from app.ai.demo_provider import DemoAIProvider
    from app.ai.live_provider import LiveAIProvider

    active_settings = settings or get_settings()
    if active_settings.DEMO_MODE:
        return DemoAIProvider()
    return LiveAIProvider(settings=active_settings)
