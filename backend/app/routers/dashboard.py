from datetime import date
from typing import Annotated

from fastapi import APIRouter, Query

from app.schemas.api import DashboardResponse
from app.services import dashboard

router = APIRouter(tags=["dashboard"])


# school_catchup yalnız FEATURE_LADDER açıkken yanıtta bulunur; atanmamış alan gönderilmez.
@router.get("/dashboard", response_model=DashboardResponse, response_model_exclude_unset=True)
def read_dashboard(
    class_id: Annotated[str, Query()],
    on_date: Annotated[date, Query(alias="date")],
) -> DashboardResponse:
    return dashboard.build_dashboard(class_id, on_date)
