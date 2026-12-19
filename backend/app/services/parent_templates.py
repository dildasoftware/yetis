from app.schemas.common import Subject

# Kaynak: docs/parent-templates.md (T-29, F26).
SHORT_TEMPLATE = (
    "Sayın veli, {ad} bu ay {gün} gün derslere katılamadı. "
    "Kaçırdığı konular: {konu} ({ders}). "
    "Telafiye uygulamadan ulaşabilir, basılı paketi okuldan alabilirsiniz."
)
GUIDANCE_TEMPLATE = (
    "Sayın veli, {ad} bu ay {gün} gün derslere katılamadı. "
    "Kaçırdığı konular: {konu} ({ders}). "
    "Telafiyi birlikte planlamak için okulun rehberlik servisiyle yüz yüze görüşebilirsiniz."
)

MAX_PARENT_MESSAGE_CHARS = 300
MAX_TOPICS_SHOWN = 3
ELLIPSIS = "…"

FORBIDDEN_WORDS = (
    "neden",
    "niçin",
    "mazeret",
    "yine",
    "maalesef",
    "ihmal",
    "disiplinsiz",
    "sorumsuz",
)

SUBJECT_LABELS: dict[Subject, str] = {"MATH": "Matematik", "SCI": "Fen Bilimleri"}


def _truncate(text: str, max_len: int) -> str:
    if len(text) <= max_len:
        return text
    if max_len <= len(ELLIPSIS):
        return ELLIPSIS[: max(max_len, 0)]
    return text[: max_len - len(ELLIPSIS)].rstrip() + ELLIPSIS


def _dedupe_topics(topics: list[tuple[str, Subject]]) -> list[tuple[str, Subject]]:
    seen: set[tuple[str, Subject]] = set()
    result: list[tuple[str, Subject]] = []
    for raw_topic, subject in topics:
        topic = raw_topic.strip()
        if not topic:
            continue
        key = (topic, subject)
        if key not in seen:
            seen.add(key)
            result.append(key)
    return result


def _format_subjects(items: list[tuple[str, Subject]]) -> str:
    labels: list[str] = []
    for _, subject in items:
        label = SUBJECT_LABELS[subject]
        if label not in labels:
            labels.append(label)
    return " ve ".join(labels)


def _format_topic_part(items: list[tuple[str, Subject]], limit: int) -> tuple[str, str]:
    shown = items[:limit]
    extra = len(items) - len(shown)
    topic_str = ", ".join(topic for topic, _ in shown)
    if extra > 0:
        topic_str = f"{topic_str} ve {extra} konu daha"
    return topic_str, _format_subjects(shown)


def render_f26_message(
    student_name: str,
    monthly_days: int,
    topics: list[tuple[str, Subject]],
    *,
    is_guidance: bool,
) -> str:
    """F26 veli mesajı gövdesini üretir; en fazla 3 konu ve 300 karakter sınırını korur."""
    template = GUIDANCE_TEMPLATE if is_guidance else SHORT_TEMPLATE
    name = student_name.strip()
    unique_topics = _dedupe_topics(topics)
    if not unique_topics:
        text = template.format(ad=name, gün=monthly_days, konu="—", ders="—")
        return _truncate(text, MAX_PARENT_MESSAGE_CHARS)

    for limit in range(min(MAX_TOPICS_SHOWN, len(unique_topics)), 0, -1):
        topic_str, subject_str = _format_topic_part(unique_topics, limit)
        candidate = template.format(ad=name, gün=monthly_days, konu=topic_str, ders=subject_str)
        if len(candidate) <= MAX_PARENT_MESSAGE_CHARS:
            return candidate

    first_topic, first_subject = unique_topics[0]
    extra = len(unique_topics) - 1
    suffix = f" ve {extra} konu daha" if extra > 0 else ""
    subject_str = SUBJECT_LABELS[first_subject]
    fixed = len(template.format(ad=name, gün=monthly_days, konu=suffix, ders=subject_str))
    room = MAX_PARENT_MESSAGE_CHARS - fixed
    if room > len(ELLIPSIS):
        return template.format(
            ad=name,
            gün=monthly_days,
            konu=_truncate(first_topic, room) + suffix,
            ders=subject_str,
        )

    short_topic = _truncate(first_topic, len(ELLIPSIS) + 1)
    name_fixed = len(
        template.format(ad="", gün=monthly_days, konu=short_topic + suffix, ders=subject_str)
    )
    name_room = max(MAX_PARENT_MESSAGE_CHARS - name_fixed, 0)
    short_name = _truncate(name, name_room)
    return template.format(
        ad=short_name,
        gün=monthly_days,
        konu=short_topic + suffix,
        ders=subject_str,
    )
