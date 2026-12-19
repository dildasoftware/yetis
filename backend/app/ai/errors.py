from typing import Any

from app.errors import AppError


class AIUnavailableError(AppError):
    """Yapay zekâ servisine ulaşılamadığında veya demo kaydı bulunamadığında fırlatılır."""

    def __init__(
        self,
        message: str = (
            "Yapay zekâya şu anda ulaşılamıyor. Tekrar deneyebilir veya demo moduna geçebilirsiniz."
        ),
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__("AI_UNAVAILABLE", message, 503, details)


class AIBadOutputError(AppError):
    """Yapay zekâ yanıtı yeniden denemeye rağmen şemaya uymadığında fırlatılır."""

    def __init__(
        self,
        message: str = "Yapay zekâ geçerli bir yanıt üretemedi.",
        details: dict[str, Any] | None = None,
    ) -> None:
        super().__init__("AI_BAD_OUTPUT", message, 502, details)
