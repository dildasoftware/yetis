import { Mascot } from '../components/Mascot';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { getStudentPackages } from '../api/client';
import type { ProgressState, StudentPackageCard } from '../api/types';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { StatusBadge } from '../components/StatusBadge';
import { StateMark } from '../components/StateMark';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
import styles from './StudentPackages.module.css';

const s = strings.pages.studentPackages;
const QUESTIONS_PER_PACKAGE = 3;

const DAY = new Intl.DateTimeFormat('tr-TR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

function dayLabel(isoDate: string) {
  return DAY.format(new Date(`${isoDate}T12:00:00Z`));
}

function actionLabel(state: ProgressState) {
  if (state === 'not_started') return s.start;
  return state === 'done' ? s.review : s.resume;
}

function PackageCard({ studentId, card }: { studentId: string; card: StudentPackageCard }) {
  const href = `/student/${encodeURIComponent(studentId)}/package/${encodeURIComponent(card.package_id)}`;
  const solved = card.solved_question_ids?.length;
  return (
    <li className={styles.card} data-subject={card.subject}>
      <p className={styles.meta}>
        {strings.subjects[card.subject]} · {dayLabel(card.date)}
      </p>
      <h2 className={styles.topic}>{card.topic}</h2>
      <div className={styles.badges}>
        <StatusBadge kind={card.state} size="sm" />
        <span className={styles.approved}>{s.approved}</span>
      </div>
      {solved !== undefined && (
        <div className={styles.questionProgress}>
          {strings.journey.questions(solved)}
          <div
            className={styles.segments}
            role="progressbar"
            aria-label={card.topic}
            aria-valuenow={solved}
            aria-valuemin={0}
            aria-valuemax={QUESTIONS_PER_PACKAGE}
            aria-valuetext={strings.journey.questions(solved)}
          >
            {Array.from({ length: QUESTIONS_PER_PACKAGE }, (_, index) => (
              <span key={index} data-filled={index < solved} aria-hidden="true" />
            ))}
          </div>
        </div>
      )}
      <Link className={styles.cta} to={href}>
        {actionLabel(card.state)}
      </Link>
    </li>
  );
}

function LessonBoxes({ cards }: { cards: StudentPackageCard[] }) {
  return (
    <section className={styles.boxes} aria-labelledby="boxes-title">
      <h2 id="boxes-title">{s.boxes}</h2>
      <ul aria-label={s.boxes}>
        {cards.map((card) => (
          <li
            key={card.package_id}
            title={`${card.topic} · ${strings.status.progress[card.state]}`}
          >
            <StateMark state={card.state} size={36} />
            <span className="visually-hidden">
              {card.topic} · {strings.status.progress[card.state]}
            </span>
          </li>
        ))}
      </ul>
      <p>
        {strings.journey.completed(
          cards.filter((card) => card.state === 'done').length,
          cards.length,
        )}
      </p>
    </section>
  );
}

export default function StudentPackages() {
  const flags = useOutletContext<Record<string, boolean>>();
  const { id = '' } = useParams();
  const { state, retry } = useApi(() => getStudentPackages(id), [id]);
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.guide}>
          <Mascot size={74} />
        </div>
        <h1 className={styles.title}>{s.title}</h1>
        <p className={styles.lead}>{s.lead}</p>
      </header>
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}
      {state.status === 'ready' && state.data.length === 0 ? (
        <EmptyState title={s.empty}>{s.emptyHint}</EmptyState>
      ) : null}
      {state.status === 'ready' && state.data.length > 0 ? (
        <div className={styles.lessons}>
          <ul className={styles.list} aria-label={s.listLabel}>
            {state.data.map((card) => (
              <PackageCard key={card.package_id} studentId={id} card={card} />
            ))}
          </ul>
          <LessonBoxes cards={state.data} />
        </div>
      ) : null}
      {flags?.journey && (
        <Link className={styles.journey} to={'/student/' + encodeURIComponent(id) + '/journey'}>
          {strings.journey.open} →
        </Link>
      )}
    </div>
  );
}
