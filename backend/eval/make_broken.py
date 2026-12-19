import argparse
import asyncio
from pathlib import Path
from tempfile import NamedTemporaryFile
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.config import Settings
from app.schemas.common import CheckId
from app.schemas.curriculum import Outcome
from app.schemas.package import QUESTION_COUNT, MatchResult, PackageDraft, Question
from app.seed import load_outcomes
from app.services.quality.answer_check import solve_by_rule
from app.services.quality.base import CheckContext, lower_tr
from app.services.quality.readability import LanguageCheck, analyze_readability, split_sentences
from app.services.quality.rules import AccessCheck, VisualCheck

DATA_DIR = Path(__file__).resolve().parent / "data"
CLEAN_PATH = DATA_DIR / "set2_clean.jsonl"
BROKEN_PATH = DATA_DIR / "set2_broken.jsonl"
CLEAN_COUNT = 20
MAX_STEPS = 4
VISUAL_HINT = "Yalnızca kırmızıyla gösterilen bilgileri kullan."
ACCESS_HINT = "Yanıtlamadan önce bu konuyu internetten araştırın."
RULE_CHECKS = (AccessCheck(), VisualCheck(), LanguageCheck())


class OutcomeRef(BaseModel):
    model_config = ConfigDict(extra="forbid")

    outcome_id: str


class EvalPackage(BaseModel):
    model_config = ConfigDict(extra="forbid")

    match: OutcomeRef
    summary: str = Field(min_length=1)
    questions: list[Question] = Field(min_length=QUESTION_COUNT, max_length=QUESTION_COUNT)


class CleanRow(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    split: Literal["dev", "test"]
    package: EvalPackage


class BrokenRow(CleanRow):
    base_id: str
    error_type: CheckId
    note: str


def read_clean(outcomes: dict[str, Outcome]) -> list[CleanRow]:
    rows = []
    for number, line in enumerate(CLEAN_PATH.read_text(encoding="utf-8").splitlines(), start=1):
        try:
            row = CleanRow.model_validate_json(line)
        except ValidationError as error:
            raise ValueError(f"{CLEAN_PATH.name}:{number}: invalid clean package") from error
        outcome = outcomes.get(row.package.match.outcome_id)
        if row.id != f"C{number:02d}" or outcome is None or outcome.grade != 6 or outcome.is_demo:
            raise ValueError(f"{row.id}: expected a sequential ID and a verified grade 6 outcome")
        if not row.package.summary.strip():
            raise ValueError(f"{row.id}: empty summary")
        for index, question in enumerate(row.package.questions, start=1):
            if (
                question.id != f"Q{index}"
                or len({choice.strip() for choice in question.choices}) != len(question.choices)
                or not 1 <= len(question.steps) <= MAX_STEPS
                or not all(
                    text.strip()
                    for text in (question.text, question.hint, *question.choices, *question.steps)
                )
            ):
                raise ValueError(f"{row.id}/{question.id}: invalid question content")
        rows.append(row)
    if len(rows) != CLEAN_COUNT or {row.split for row in rows} != {"dev", "test"}:
        raise ValueError(f"Expected {CLEAN_COUNT} clean packages with dev and test splits")
    return rows


def replace_question(pkg: EvalPackage, index: int, question: Question) -> EvalPackage:
    questions = pkg.questions.copy()
    questions[index] = question
    return pkg.model_copy(update={"questions": questions})


def outcome_donor(rows: list[CleanRow], index: int, outcomes: dict[str, Outcome]) -> CleanRow:
    base = rows[index]
    outcome = outcomes[base.package.match.outcome_id]
    candidates = [
        row
        for row in rows[index + 1 :] + rows[:index]
        if row.split == base.split
        and row.package.match.outcome_id != outcome.id
        and outcomes[row.package.match.outcome_id].subject == outcome.subject
    ]
    if not candidates:
        raise ValueError(f"{base.id}: no different outcome in the same subject and split")
    # Fen konuları arasında mümkünse farklı bir ünite seç.
    unit = outcome.id.rsplit(".", 1)[0]
    return min(candidates, key=lambda row: row.package.match.outcome_id.rsplit(".", 1)[0] == unit)


def variants_for(
    row: CleanRow, donor: CleanRow, question_index: int
) -> tuple[tuple[CheckId, EvalPackage, str], ...]:
    pkg, other = row.package, donor.package
    question = pkg.questions[question_index]
    wrong_answer = question.model_copy(
        update={"answer_index": (question.answer_index + 1) % len(question.choices)}
    )
    visual = question.model_copy(update={"hint": VISUAL_HINT})
    access = question.model_copy(update={"hint": ACCESS_HINT})
    first, *rest = split_sentences(pkg.summary)
    long_sentence = ", ".join([first, *(lower_tr(part[0]) + part[1:] for part in rest)]) + "."
    return (
        (
            "ANSWER",
            replace_question(pkg, question_index, wrong_answer),
            f"{question.id} anahtarı değişti.",
        ),
        (
            "VISUAL",
            replace_question(pkg, question_index, visual),
            f"{question.id} ipucu renge bağlı.",
        ),
        (
            "ACCESS",
            replace_question(pkg, question_index, access),
            f"{question.id} ipucu internet istiyor.",
        ),
        (
            "LANGUAGE",
            pkg.model_copy(update={"summary": long_sentence}),
            "Özet tek uzun cümle oldu.",
        ),
        (
            "OUTCOME",
            pkg.model_copy(update={"summary": other.summary, "questions": other.questions}),
            f"Özet ve sorular {other.match.outcome_id} kazanımına ait ({donor.id}).",
        ),
    )


def make_broken(rows: list[CleanRow], outcomes: dict[str, Outcome]) -> list[BrokenRow]:
    broken = []
    for index, row in enumerate(rows):
        donor = outcome_donor(rows, index, outcomes)
        for kind, package, note in variants_for(row, donor, index % QUESTION_COUNT):
            broken.append(
                BrokenRow(
                    id=f"B{len(broken) + 1:03d}",
                    base_id=row.id,
                    split=row.split,
                    error_type=kind,
                    package=package,
                    note=note,
                )
            )
    return broken


async def verify_package(
    row: CleanRow,
    base: CleanRow,
    outcome: Outcome,
    settings: Settings,
    error_type: CheckId | None = None,
) -> int:
    pkg = row.package
    draft = PackageDraft(
        slot_id=row.id,
        date="2026-12-14",
        subject=outcome.subject,
        grade=outcome.grade,
        match=MatchResult(outcome_id=outcome.id, confidence="high"),
        summary=pkg.summary,
        questions=pkg.questions,
    )
    context = CheckContext(subject=outcome.subject, outcome=outcome, settings=settings)
    checks = await asyncio.gather(*(check.run(draft, context) for check in RULE_CHECKS))
    for check in checks:
        expected_status = "FAIL" if check.id == error_type else "PASS"
        if check.status != expected_status:
            raise ValueError(f"{row.id}: {check.id} {check.status}, expected {expected_status}")
    longest = analyze_readability(pkg.summary).max_sentence_words
    if error_type == "LANGUAGE" and longest <= settings.MAX_SENTENCE_WORDS:
        raise ValueError(f"{row.id}: the summary must exceed the longest sentence limit")
    supported = 0
    for question, original in zip(pkg.questions, base.package.questions, strict=True):
        matched, solution = solve_by_rule(question)
        if not matched:
            continue
        supported += 1
        wrong_key = error_type == "ANSWER" and question.answer_index != original.answer_index
        if solution is None or (solution != question.answer_index) != wrong_key:
            raise ValueError(f"{row.id}/{question.id}: unexpected rule-based answer")
    return supported


async def verify_rows(
    clean: list[CleanRow], broken: list[BrokenRow], outcomes: dict[str, Outcome]
) -> int:
    settings = Settings(_env_file=None, DEMO_MODE=True)
    supported = 0
    by_id = {row.id: row for row in clean}
    for row in clean:
        supported += await verify_package(
            row, row, outcomes[row.package.match.outcome_id], settings
        )
    for row in broken:
        await verify_package(
            row,
            by_id[row.base_id],
            outcomes[row.package.match.outcome_id],
            settings,
            row.error_type,
        )
    return supported


def write_broken(data: bytes) -> None:
    temp_path: Path | None = None
    try:
        with NamedTemporaryFile(dir=DATA_DIR, delete=False) as output:
            temp_path = Path(output.name)
            output.write(data)
        temp_path.replace(BROKEN_PATH)
    finally:
        if temp_path is not None:
            temp_path.unlink(missing_ok=True)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate and validate Yetiş Set 2 variants.")
    parser.add_argument(
        "--check", action="store_true", help="Verify the committed file without writing."
    )
    args = parser.parse_args()
    outcomes = {outcome.id: outcome for outcome in load_outcomes()}
    try:
        clean = read_clean(outcomes)
        broken = make_broken(clean, outcomes)
        rule_answers = asyncio.run(verify_rows(clean, broken, outcomes))
        expected = "".join(row.model_dump_json() + "\n" for row in broken).encode("utf-8")
        if args.check:
            if BROKEN_PATH.read_bytes().replace(b"\r\n", b"\n") != expected:
                raise ValueError(f"{BROKEN_PATH.name} differs from the generated data")
        else:
            write_broken(expected)
    except (OSError, ValueError) as error:
        parser.exit(1, f"Set 2: {error}\n")
    print(f"Set 2: {len(clean)} clean packages, {len(broken)} deterministic variants")
    print(f"Local rules verified; {rule_answers} clean questions solved by the answer rule")


if __name__ == "__main__":
    main()
