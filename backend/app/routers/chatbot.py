from typing import Annotated

from fastapi import APIRouter, Depends, Request

from app.ai import AIProvider, get_provider
from app.schemas.chatbot import ChatRequest, ChatResponse
from app.security import require_live_pin
from app.services import chatbot

router = APIRouter(prefix="/chat", tags=["chatbot"])


def get_ai_provider() -> AIProvider:
    return get_provider()


@router.post("/science", response_model=ChatResponse)
async def science_chat(
    body: ChatRequest,
    request: Request,
    allow_live: Annotated[bool, Depends(require_live_pin)],
    provider: Annotated[AIProvider, Depends(get_ai_provider)],
) -> ChatResponse:
    return await chatbot.answer_question(
        body, provider=provider, allow_live=allow_live and request.state.identity.role == "teacher"
    )
