from typing import Annotated

from fastapi import APIRouter, Depends, Header, Query, Request
from pydantic import BaseModel, ConfigDict, Field

from app.ai import AIProvider, LiveAIProvider, get_provider
from app.config import get_settings
from app.errors import AppError
from app.schemas.api import ApproveRequest, GenerateRequest, RejectRequest
from app.schemas.package import QUESTION_COUNT, Package, Question
from app.security import require_live_pin, select_provider, validate_live_pin
from app.services import packages

router = APIRouter(prefix="/packages", tags=["packages"])


def get_ai_provider() -> AIProvider:
    return get_provider()


async def review_provider(
    request: Request,
    provider: Annotated[AIProvider, Depends(get_ai_provider)],
    allow_live: Annotated[bool, Depends(require_live_pin)],
    pin: Annotated[str | None, Header(alias="X-Live-Pin")] = None,
) -> AIProvider:
    settings = get_settings()
    if settings.DEMO_MODE and settings.JURY_LIVE_PACKAGES and pin is not None:
        if (
            not getattr(request.app.state, "public_demo", False)
            or request.state.identity.role != "teacher"
            or not settings.ai_ready
            or not validate_live_pin(pin)
        ):
            raise AppError("FORBIDDEN", "Canlı paket için özel öğretmen PIN’ini kontrol edin.", 403)
        reserve = getattr(request.app.state, "reserve_live_package", None)
        if reserve is None:
            raise AppError("AI_UNAVAILABLE", "Canlı paket kotası yapılandırılmadı.", 503)
        await reserve(settings.LIVE_RATE_PER_MIN)
        return LiveAIProvider(settings)
    return select_provider(provider, allow_live=allow_live)


class PackageUpdateRequest(BaseModel):
    """Öğretmen düzeltmesi; frontend tam Package gönderse de yalnız summary ve questions alınır."""

    model_config = ConfigDict(extra="ignore")

    summary: str
    questions: list[Question] = Field(min_length=QUESTION_COUNT, max_length=QUESTION_COUNT)


@router.post("/generate", response_model=Package)
async def generate(
    body: GenerateRequest,
    provider: Annotated[AIProvider, Depends(review_provider)],
    regenerate: Annotated[bool, Query()] = False,
    return_package_id: str | None = None,
) -> Package:
    if return_package_id is not None:
        return await packages.regenerate_return_package(
            return_package_id, body.slot_id, body.date, provider
        )
    return await packages.generate_for_slot(
        body.slot_id,
        body.date,
        regenerate=regenerate,
        provider=provider,
    )


@router.get("/{package_id}", response_model=Package)
def read_package(package_id: str) -> Package:
    return packages.get(package_id)


@router.put("/{package_id}", response_model=Package)
async def update_package(
    package_id: str,
    body: PackageUpdateRequest,
    provider: Annotated[AIProvider, Depends(review_provider)],
) -> Package:
    return await packages.update(
        package_id,
        body.summary,
        body.questions,
        provider=provider,
    )


@router.post("/{package_id}/approve", response_model=Package)
def approve_package(package_id: str, body: ApproveRequest) -> Package:
    return packages.approve(package_id, body.acknowledged_warnings)


@router.post("/{package_id}/reject", response_model=Package)
def reject_package(package_id: str, body: RejectRequest) -> Package:
    return packages.reject(package_id, body.reason)
