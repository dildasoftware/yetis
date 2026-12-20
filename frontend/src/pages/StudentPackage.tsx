import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { ApiError, getPackage } from '../api/client';
import { answerLesson, forgetLesson, networkFailure, savedLesson } from '../lib/offlineQueue';
import { studentCards } from '../lib/studentCards';
import { OfflineLessonStatus } from '../components/OfflineLessonStatus';
import type { Package, StudentPackageCard } from '../api/types';
import { IconLab, IconVideo } from '../components/Icons';
import { Mascot } from '../components/Mascot';
import { LearnMoreSection } from '../components/LearnMoreSection';
import { QuestionCard } from '../components/QuestionCard';
import { ReadAloudButton } from '../components/ReadAloudButton';
import { ErrorState, LoadingState } from '../components/StateViews';
import { StepProgress } from '../components/StepProgress';
import { useApi } from '../hooks/useApi';
import { linksForOutcome } from '../lib/curriculum';
import { strings } from '../lib/strings';
import { readPosition, writePosition } from '../lib/readingPosition';
import { readingSections } from '../lib/guidedReading';
import styles from './StudentPackage.module.css';

const s = strings.pages.studentPackage;
const STEP = { missed: 0, learn: 1, practice: 2, done: 3 } as const;

/** Adım değişince odak başlığa gelir; ekran okuyucu yeni adımı duyurur. */
function StepHeading({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <h1 ref={ref} tabIndex={-1} className={styles.title}>
      {children}
    </h1>
  );
}

function splitSentences(text: string) {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function MissedStep(props: { pkg: Package; card?: StudentPackageCard; onNext: () => void }) {
  const { pkg, card, onNext } = props;
  const subject = strings.subjects[pkg.subject];
  return (
    <section className={styles.panel}>
      <Mascot size={110} />
      <StepHeading>{s.missedTitle(subject)}</StepHeading>
      <p className={styles.lead}>{s.missedLead}</p>
      <div className={styles.topic}>
        <p className={styles.topicLabel}>{s.missedTopic}</p>
        <p className={styles.topicText}>{card?.topic ?? pkg.match.outcome_id}</p>
        {pkg.match.is_estimated ? <span className={styles.estimated}>{s.estimated}</span> : null}
      </div>
      <button type="button" className={styles.primary} onClick={onNext}>
        {s.startLearning}
      </button>
    </section>
  );
}

function LearnStep({
  summary,
  onNext,
  positionKey,
}: {
  summary: string;
  onNext: () => void;
  positionKey: string;
}) {
  const features = useOutletContext<Record<string, boolean>>();
  const sections = readingSections(summary);
  const sentences = splitSentences(sections.normal || sections.easy || sections.example);
  const [focus, setFocus] = useState(false);
  const [shown, setShown] = useState(() =>
    Math.max(1, Math.min(sentences.length, readPosition(positionKey))),
  );
  useEffect(() => writePosition(positionKey, shown), [positionKey, shown]);
  const last = shown >= sentences.length;
  return (
    <section className={styles.panel}>
      <StepHeading>{s.learnTitle}</StepHeading>
      {features?.tts && (
        <ReadAloudButton
          text={focus ? (sentences[shown - 1] ?? '') : sentences.slice(0, shown).join(' ')}
          className={styles.secondary}
        />
      )}
      <button
        type="button"
        className={styles.secondary}
        aria-pressed={focus}
        onClick={() => setFocus(!focus)}
      >
        {focus ? strings.guided.all : strings.guided.focus}
      </button>
      <ol className={styles.sentences} aria-live="polite">
        {sentences.slice(0, shown).map(
          (sentence, index) =>
            (!focus || index === shown - 1) && (
              <li key={index} className={styles.sentence}>
                <span className={styles.sentenceNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <span>{sentence}</span>
              </li>
            ),
        )}
      </ol>
      {(['easy', 'example'] as const).map(
        (kind) =>
          sections[kind] && (
            <details key={kind}>
              <summary>{strings.guided[kind]}</summary>
              <p>{sections[kind]}</p>
              {features?.tts && (
                <ReadAloudButton text={sections[kind]} className={styles.secondary} />
              )}
            </details>
          ),
      )}
      <p className={styles.muted}>{s.learnStep(shown, sentences.length)}</p>
      {last ? (
        <button type="button" className={styles.primary} onClick={onNext}>
          {s.startQuestions}
        </button>
      ) : (
        <button type="button" className={styles.secondary} onClick={() => setShown((n) => n + 1)}>
          {s.nextSentence}
        </button>
      )}
    </section>
  );
}

function PracticeStep(props: {
  pkg: Package;
  positions: number[];
  card?: StudentPackageCard;
  studentId: string;
  onDone: () => void;
}) {
  const features = useOutletContext<Record<string, boolean>>();
  const { pkg, positions, card, studentId, onDone } = props;
  const [index, setIndex] = useState(0);
  const position = positions[index];
  const question = pkg.questions[position];
  const total = pkg.questions.length;
  const answer = (choiceIndex: number) =>
    answerLesson({
      student_id: studentId,
      package_id: pkg.id,
      question_id: question.id,
      choice_index: choiceIndex,
      channel: 'app',
    });
  return (
    <section className={styles.practice}>
      <StepHeading>{s.tryTitle}</StepHeading>
      <QuestionCard
        key={question.id}
        question={question}
        listen={features?.tts}
        number={position + 1}
        initialHint={card?.question_states?.[question.id] === 'in_progress' ? question.hint : null}
        last={index + 1 === positions.length}
        total={total}
        onAnswer={answer}
        onNext={() => (index + 1 < positions.length ? setIndex(index + 1) : onDone())}
      />
    </section>
  );
}

function DoneStep({ pkg, studentId }: { pkg: Package; studentId: string }) {
  return (
    <section className={`${styles.panel} ${styles.done}`}>
      <Mascot size={130} mood="cheer" />
      <StepHeading>{s.doneTitle}</StepHeading>
      <p className={styles.lead}>{s.doneLead(strings.subjects[pkg.subject])}</p>
      <Link className={styles.primary} to={`/student/${encodeURIComponent(studentId)}`}>
        {s.backToList}
      </Link>
    </section>
  );
}

function PackageFlow({
  pkg,
  card,
  studentId,
}: {
  pkg: Package;
  card?: StudentPackageCard;
  studentId: string;
}) {
  const features = useOutletContext<Record<string, boolean>>();
  const resume = card?.state === 'in_progress' || card?.state === 'stuck';
  const practiceKey = `yetis:practice:${studentId}:${pkg.id}:v${pkg.version}`;
  const positionKey = practiceKey + ':reading';
  const positions = pkg.questions.flatMap((q, index) => {
    const state = card?.question_states?.[q.id];
    const finished =
      state === 'done' || state === 'stuck' || card?.solved_question_ids?.includes(q.id);
    return resume && finished ? [] : [index];
  });
  const [step, setStep] = useState<number>(() => {
    if (resume) return positions.length ? STEP.practice : STEP.done;
    try {
      if (card?.state === 'not_started' && sessionStorage.getItem(practiceKey))
        return STEP.practice;
      if (card?.state === 'not_started' && readPosition(positionKey)) return STEP.learn;
    } catch {
      /* Session storage is optional on shared school devices. */
    }
    return STEP.missed;
  });
  useEffect(() => {
    try {
      if (step === STEP.practice) sessionStorage.setItem(practiceKey, '1');
      if (step === STEP.done) sessionStorage.removeItem(practiceKey);
    } catch {
      /* Saved answers are still available from the server. */
    }
  }, [practiceKey, step]);
  return (
    <div className={styles.page}>
      <StepProgress current={step} />
      {card && (
        <OfflineLessonStatus
          student={studentId}
          pkg={pkg}
          card={card}
          enabled={features?.offline}
        />
      )}
      {step === STEP.missed ? (
        <MissedStep pkg={pkg} card={card} onNext={() => setStep(STEP.learn)} />
      ) : null}
      {step === STEP.learn ? (
        <LearnStep
          summary={pkg.summary}
          positionKey={positionKey}
          onNext={() => {
            writePosition(positionKey, 0);
            setStep(STEP.practice);
          }}
        />
      ) : null}
      {step === STEP.practice ? (
        <PracticeStep
          pkg={pkg}
          positions={positions}
          card={card}
          studentId={studentId}
          onDone={() => setStep(STEP.done)}
        />
      ) : null}
      {step === STEP.done ? <DoneStep pkg={pkg} studentId={studentId} /> : null}
      {step !== STEP.practice && pkg.match.outcome_id ? (
        <section className={styles.resourcesBar} aria-label={s.catchupResources}>
          <p className={styles.resourcesLabel}>{s.catchupResources}</p>
          <div className={styles.resourcesRow}>
            <Link
              className={styles.resourceChip}
              data-kind="video"
              to={`/student/${encodeURIComponent(studentId)}/lessons?outcome=${encodeURIComponent(pkg.match.outcome_id)}&tab=video`}
            >
              <IconVideo size={15} />
              <span>{s.openVideoLink}</span>
            </Link>
            {linksForOutcome(pkg.match.outcome_id).some((x) => x.kind === 'simulation_embed') ? (
              <Link
                className={styles.resourceChip}
                data-kind="lab"
                to={`/student/${encodeURIComponent(studentId)}/lessons?outcome=${encodeURIComponent(pkg.match.outcome_id)}&tab=lab`}
              >
                <IconLab size={15} />
                <span>{s.openLabLink}</span>
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}
      {features?.content_links && pkg.match.outcome_id && (
        <LearnMoreSection outcomeId={pkg.match.outcome_id} visible={step !== STEP.practice} />
      )}
    </div>
  );
}

async function loadPackage(studentId: string, packageId: string) {
  const cards = await studentCards(studentId);
  const card = cards.find((item) => item.package_id === packageId);
  if (!card) throw new ApiError('NOT_FOUND', 'Package not listed for student', 404);
  const pkg = await getPackage(packageId).catch(async (error) => {
    if (networkFailure(error)) {
      const saved = await savedLesson(studentId, packageId);
      if (saved) return saved.pkg;
    }
    if (error instanceof ApiError && [401, 403, 404].includes(error.status))
      await forgetLesson(studentId, packageId);
    throw error;
  });
  if (pkg.id !== packageId || pkg.status !== 'approved') {
    await forgetLesson(studentId, packageId);
    throw new ApiError('NOT_FOUND', 'Approved package not found', 404);
  }
  return { pkg, card };
}

export default function StudentPackage() {
  const { id = '', pid = '' } = useParams();
  const { state, retry } = useApi(() => loadPackage(id, pid), [id, pid]);
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  return (
    <PackageFlow key={`${id}/${pid}`} pkg={state.data.pkg} card={state.data.card} studentId={id} />
  );
}
