import math
import re
import sqlite3
from collections import Counter
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from app.ai import AIProvider, LiveAIProvider
from app.ai.errors import AIBadOutputError, AIUnavailableError
from app.config import get_settings
from app.schemas.chatbot import (
    ChatRequest,
    ChatResponse,
    ChatSource,
    GeneratedChatAnswer,
)

MIN_PAGE_NUMBER = 11
MIN_CHUNK_CHARS = 40
MIN_RELEVANCE_SCORE = 1.6
MAX_SOURCES = 3
MAX_EXCERPT_CHARS = 220
STEM_LEN = 5

_HYPHEN_BREAK_RE = re.compile(r"([A-Za-zÇĞİÖŞÜçğıöşü])-\s*\n\s*([A-Za-zÇĞİÖŞÜçğıöşü])")
_WHITESPACE_RE = re.compile(r"\s+")
_TOKEN_RE = re.compile(r"[a-zçğıöşü0-9]{2,}")
_WORD_RE = re.compile(r"[a-zçğıöşü]{2,}")
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?])\s+")

_STOPWORDS = frozenset(
    {
        "ve",
        "ile",
        "bir",
        "bu",
        "su",
        "şu",
        "da",
        "de",
        "ki",
        "mi",
        "mı",
        "mu",
        "mü",
        "ne",
        "nedir",
        "neler",
        "nasıl",
        "neden",
        "niçin",
        "hangi",
        "kim",
        "için",
        "gibi",
        "daha",
        "çok",
        "en",
        "var",
        "yok",
        "olarak",
        "olan",
        "olur",
        "olanlar",
        "edilir",
        "yapılır",
        "bize",
        "bana",
        "anlat",
        "söyle",
        "açıkla",
        "lütfen",
        "hakkında",
        "arasındaki",
        "arasında",
        "kısaca",
        "örnek",
        "ver",
        "ya",
        "veya",
        "ama",
        "fakat",
        "ise",
        "kadar",
        "göre",
        "sonra",
        "önce",
        "her",
        "tüm",
        "bütün",
    }
)

FALLBACK_ANSWER = (
    "Bu soruyu 6. sınıf Fen Bilimleri ders kitabında bulamadım. "
    "Güneş Sistemi ve Tutulmalar, Kuvvetin Etkisinde Hareket, Canlılarda Sistemler "
    "veya Işığın Yansıması ve Renkler konularından bir soru sorabilirsin."
)


@dataclass(frozen=True)
class TextbookChunk:
    chunk_id: int
    page: str
    text: str
    tokens: tuple[str, ...]
    stems: Counter[str]


@dataclass(frozen=True)
class RetrievedChunk:
    chunk: TextbookChunk
    score: float


def _normalize_tr(text: str) -> str:
    return text.replace("İ", "i").replace("I", "ı").lower()


def _clean_text(raw: str) -> str:
    joined = _HYPHEN_BREAK_RE.sub(r"\1\2", raw)
    # Ders kitabı PDF'lerinde görülen doldurma noktalarını ve fazla boşlukları sadeleştir.
    no_dots = re.sub(r"[.…]{4,}", " ", joined)
    return _WHITESPACE_RE.sub(" ", no_dots).strip()


def _stem(token: str) -> str:
    return token[:STEM_LEN] if len(token) >= STEM_LEN else token


def _tokenize_tr(text: str) -> list[str]:
    norm = _normalize_tr(text)
    return [tok for tok in _TOKEN_RE.findall(norm) if tok not in _STOPWORDS]


def safe_question(question: str, vocabulary: frozenset[str]) -> str:
    """Soruyu ders kitabı sözcükleri ve soru sözcükleriyle sınırlar; ad ve sayılar düşer."""
    kept = [
        token
        for token in _WORD_RE.findall(_normalize_tr(question))
        if token in _STOPWORDS or token in vocabulary
    ]
    return " ".join(kept)


def _parse_page_number(label: str) -> int | None:
    digits = re.match(r"^\d+", label.strip())
    return int(digits.group(0)) if digits else None


@lru_cache(maxsize=4)
def _load_chunks_cached(db_path_str: str, mtime_ns: int) -> tuple[TextbookChunk, ...]:
    del mtime_ns  # Yalnız önbellek anahtarı olarak kullanılır.
    uri = f"file:{db_path_str}?mode=ro"
    conn = sqlite3.connect(uri, uri=True)
    try:
        rows = conn.execute(
            """
            SELECT d.id, d.string_value, COALESCE(p.string_value, '')
            FROM embedding_metadata d
            LEFT JOIN embedding_metadata p ON p.id = d.id AND p.key = 'page_label'
            WHERE d.key = 'chroma:document'
            ORDER BY d.id
            """
        ).fetchall()
    finally:
        conn.close()

    chunks: list[TextbookChunk] = []
    for row_id, raw_doc, page_label in rows:
        if not raw_doc:
            continue
        page_num = _parse_page_number(str(page_label))
        if page_num is not None and page_num < MIN_PAGE_NUMBER:
            continue
        cleaned = _clean_text(str(raw_doc))
        if len(cleaned) < MIN_CHUNK_CHARS:
            continue
        tokens = tuple(_tokenize_tr(cleaned))
        if not tokens:
            continue
        stems = Counter(_stem(tok) for tok in tokens)
        chunks.append(
            TextbookChunk(
                chunk_id=int(row_id),
                page=str(page_label or "?"),
                text=cleaned,
                tokens=tokens,
                stems=stems,
            )
        )
    return tuple(chunks)


def load_chunks(db_path: Path | None = None) -> tuple[TextbookChunk, ...]:
    path = db_path or get_settings().CHATBOT_DB_PATH
    if not path.is_file():
        return ()
    return _load_chunks_cached(str(path.resolve()), path.stat().st_mtime_ns)


@lru_cache(maxsize=4)
def _load_vocabulary_cached(db_path_str: str, mtime_ns: int) -> frozenset[str]:
    chunks = _load_chunks_cached(db_path_str, mtime_ns)
    return frozenset(token for chunk in chunks for token in chunk.tokens)


def load_vocabulary(db_path: Path | None = None) -> frozenset[str]:
    path = db_path or get_settings().CHATBOT_DB_PATH
    if not path.is_file():
        return frozenset()
    return _load_vocabulary_cached(str(path.resolve()), path.stat().st_mtime_ns)


def _compute_idf(chunks: tuple[TextbookChunk, ...], query_stems: set[str]) -> dict[str, float]:
    total = len(chunks)
    idf: dict[str, float] = {}
    for st in query_stems:
        df = sum(1 for chunk in chunks if st in chunk.stems)
        idf[st] = math.log((total + 1) / (df + 1)) + 1.0
    return idf


def retrieve_chunks(
    question: str,
    *,
    db_path: Path | None = None,
    top_k: int | None = None,
) -> list[RetrievedChunk]:
    chunks = load_chunks(db_path)
    query_tokens = _tokenize_tr(question)
    if not chunks or not query_tokens:
        return []

    limit = top_k if top_k is not None else get_settings().CHATBOT_TOP_K
    query_stems = [_stem(tok) for tok in query_tokens]
    unique_stems = set(query_stems)
    idf = _compute_idf(chunks, unique_stems)
    norm_phrase = " ".join(query_tokens)

    scored: list[RetrievedChunk] = []
    for chunk in chunks:
        doc_len = max(1, len(chunk.tokens))
        tf_score = 0.0
        matched_stems = 0
        for st in unique_stems:
            freq = chunk.stems.get(st, 0)
            if freq > 0:
                matched_stems += 1
                # BM25 benzeri doygunluk: uzun sayfaların küçük sayfalara haksız baskınlığını önler.
                tf_norm = (freq * 2.2) / (freq + 1.2 * (0.35 + 0.65 * (doc_len / 120.0)))
                tf_score += tf_norm * idf[st]
        if matched_stems == 0:
            continue

        coverage_bonus = (matched_stems / len(unique_stems)) * 1.5
        has_phrase = len(query_tokens) >= 2 and norm_phrase in _normalize_tr(chunk.text)
        phrase_bonus = 2.0 if has_phrase else 0.0
        total_score = tf_score + coverage_bonus + phrase_bonus
        if total_score >= MIN_RELEVANCE_SCORE:
            scored.append(RetrievedChunk(chunk=chunk, score=total_score))

    scored.sort(key=lambda item: item.score, reverse=True)
    return scored[:limit]


def _pick_sentences(text: str, query_stems: set[str], max_sentences: int = 3) -> list[str]:
    candidates = []
    for raw in _SENTENCE_SPLIT_RE.split(text):
        sentence = raw.strip()
        if len(sentence) < 25 or len(sentence) > 360:
            continue
        if "…" in sentence or sentence.count("_") >= 3:
            continue
        sent_stems = {_stem(tok) for tok in _tokenize_tr(sentence)}
        overlap = len(sent_stems & query_stems)
        candidates.append((overlap, sentence))

    candidates.sort(key=lambda pair: pair[0], reverse=True)
    picked = [sent for overlap, sent in candidates if overlap > 0][:max_sentences]
    if not picked:
        picked = [sent for _, sent in candidates[:2]]
    return picked


def _build_extractive_answer(question: str, retrieved: list[RetrievedChunk]) -> str:
    query_stems = {_stem(tok) for tok in _tokenize_tr(question)}
    top = retrieved[0].chunk
    chosen = _pick_sentences(top.text, query_stems, max_sentences=3)
    if len(chosen) < 2 and len(retrieved) > 1:
        extra = _pick_sentences(retrieved[1].chunk.text, query_stems, max_sentences=1)
        chosen.extend(extra)

    body = " ".join(chosen).strip() if chosen else top.text[:320].strip()
    return f"MEB 6. Sınıf Fen Bilimleri ders kitabına göre (s. {top.page}): {body}"


def _format_context(retrieved: list[RetrievedChunk]) -> str:
    return "\n\n".join(f"[Sayfa {item.chunk.page}]\n{item.chunk.text}" for item in retrieved)


async def answer_question(
    req: ChatRequest,
    *,
    provider: AIProvider | None = None,
    allow_live: bool = False,
    db_path: Path | None = None,
) -> ChatResponse:
    retrieved = retrieve_chunks(req.question, db_path=db_path)
    if not retrieved:
        return ChatResponse(answer=FALLBACK_ANSWER, sources=[], mode="RAG_LOCAL")

    sources = [
        ChatSource(page=item.chunk.page, excerpt=item.chunk.text[:MAX_EXCERPT_CHARS].strip())
        for item in retrieved[:MAX_SOURCES]
    ]

    if allow_live and isinstance(provider, LiveAIProvider):
        query = safe_question(req.question, load_vocabulary(db_path))
        keywords = [token for token in query.split() if token not in _STOPWORDS]
        if keywords:
            try:
                generated = await provider.complete_json(
                    "science_chat",
                    "science_chat",
                    {
                        "question": query,
                        "context_text": _format_context(retrieved),
                    },
                    GeneratedChatAnswer,
                )
                return ChatResponse(answer=generated.answer.strip(), sources=sources, mode="LIVE")
            except (AIUnavailableError, AIBadOutputError):
                pass

    return ChatResponse(
        answer=_build_extractive_answer(req.question, retrieved),
        sources=sources,
        mode="RAG_LOCAL",
    )
