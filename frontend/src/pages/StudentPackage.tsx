import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { ApiError, getPackage } from '../api/client';
import { answerLesson, forgetLesson, networkFailure, savedLesson } from '../lib/offlineQueue';
import { studentCards } from '../lib/studentCards';
import { OfflineLessonStatus } from '../components/OfflineLessonStatus';
import type { Package, StudentPackageCard } from '../api/types';
import { Mascot } from '../components/Mascot';
import { LearnMoreSection } from '../components/LearnMoreSection';
import { QuestionCard } from '../components/QuestionCard';
import { ErrorState, LoadingState } from '../components/StateViews';
import { StepProgress } from '../components/StepProgress';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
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

function LearnStep({ summary, onNext }: { summary: string; onNext: () => void }) {
  const sentences = splitSentences(summary);
  const [shown, setShown] = useState(1);
  const last = shown >= sentences.length;
  return (
    <section className={styles.panel}>
      <StepHeading>{s.learnTitle}</StepHeading>
      <ol className={styles.sentences} aria-live="polite">
        {sentences.slice(0, shown).map((sentence, index) => (
          <li key={index} className={styles.sentence}>
            <span className={styles.sentenceNumber} aria-hidden="true">
              {index + 1}
            </span>
            <span>{sentence}</span>
          </li>
        ))}
      </ol>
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

function PracticeStep(props: { pkg: Package; studentId: string; onDone: () => void }) {
  const { pkg, studentId, onDone } = props;
  const [index, setIndex] = useState(0);
  const question = pkg.questions[index];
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
        number={index + 1}
        total={total}
        onAnswer={answer}
        onNext={() => (index + 1 < total ? setIndex(index + 1) : onDone())}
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
  const [step, setStep] = useState<number>(STEP.missed);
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
        <LearnStep summary={pkg.summary} onNext={() => setStep(STEP.practice)} />
      ) : null}
      {step === STEP.practice ? (
        <PracticeStep pkg={pkg} studentId={studentId} onDone={() => setStep(STEP.done)} />
      ) : null}
      {step === STEP.done ? <DoneStep pkg={pkg} studentId={studentId} /> : null}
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
  return <PackageFlow pkg={state.data.pkg} card={state.data.card} studentId={id} />;
}
