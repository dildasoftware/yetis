from app import seed
from app.errors import NotFoundError
from app.schemas.common import Subject
from app.schemas.progress import ParentMessage
from app.services import packages
from app.services.catalog import weekly_topic

# Tek SMS önizlemesi; F26 (T-30) gün sayısını eklerken de bu sınır korunur.
MAX_PARENT_MESSAGE_CHARS = 300

SUBJECT_NAMES: dict[Subject, str] = {"MATH": "matematik", "SCI": "fen bilimleri"}

# Devamsızlığın nedeni sorulmaz ve veli suçlanmaz; metin yalnız ne kaçırıldığını ve paketin
# nereden alınacağını söyler (uygulama, okul bilgisayarı, basılı kâğıt).
DELIVERY = (
    "Telafi paketi Yetiş uygulamasında hazır. "
    "Okul bilgisayarında çözebilir ya da basılı paketi okuldan alabilirsiniz."
)
TEMPLATE = "Sayın veli, çocuğunuz {subject} dersinde {topic} konusunu kaçırdı. " + DELIVERY
TEMPLATE_NO_TOPIC = "Sayın veli, çocuğunuz {subject} dersini kaçırdı. " + DELIVERY
ELLIPSIS = "…"


def _turkish_lower(text: str) -> str:
    return text.replace("I", "ı").replace("İ", "i").lower()


def _fit_topic(subject: str, topic: str) -> str:
    """Konu adı uzunsa metin sınıra sığana kadar kısaltılır; diğer bilgiler hep kalır."""
    fixed = len(TEMPLATE.format(subject=subject, topic=""))
    room = MAX_PARENT_MESSAGE_CHARS - fixed
    if len(topic) <= room:
        return topic
    return topic[: max(room - len(ELLIPSIS), 0)].rstrip() + ELLIPSIS


def render_parent_text(subject: Subject, topic: str) -> str:
    subject_name = SUBJECT_NAMES[subject]
    if not topic.strip():
        return TEMPLATE_NO_TOPIC.format(subject=subject_name)
    fitted = _fit_topic(subject_name, _turkish_lower(topic.strip()))
    return TEMPLATE.format(subject=subject_name, topic=fitted)


def parent_message(package_id: str, student_id: str) -> ParentMessage:
    """Öğretmen inceleme ekranındaki veli SMS önizlemesi; gönderim yapılmaz."""
    pkg = packages.get(package_id)
    school_class = seed.load_class()
    if school_class is None or all(s.id != student_id for s in school_class.students):
        raise NotFoundError("Öğrenci bulunamadı.", {"student_id": student_id})

    text = render_parent_text(pkg.subject, weekly_topic(pkg.grade, pkg.subject, pkg.date))
    return ParentMessage(
        student_id=student_id,
        package_id=package_id,
        text=text,
        char_count=len(text),
        absent_days_this_month=None,
    )
