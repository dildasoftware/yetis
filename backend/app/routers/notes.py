from datetime import date

from fastapi import APIRouter, Response

from app.schemas.api import NoteRequest
from app.schemas.package import LessonNote
from app.services import notes

router = APIRouter(tags=["notes"])


@router.post("/notes", response_model=LessonNote)
def create_or_update_note(body: NoteRequest) -> LessonNote:
    return notes.save_note(body)


@router.delete("/notes", status_code=204)
def delete_note(slot_id: str, date: date) -> Response:
    notes.delete_note(slot_id, date.isoformat())
    return Response(status_code=204)
