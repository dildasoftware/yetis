from fastapi import APIRouter

from app.schemas.api import NoteRequest
from app.schemas.package import LessonNote
from app.services import notes

router = APIRouter(tags=["notes"])


@router.post("/notes", response_model=LessonNote)
def create_or_update_note(body: NoteRequest) -> LessonNote:
    return notes.save_note(body)
