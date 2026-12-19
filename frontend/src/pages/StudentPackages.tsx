import { Mascot } from '../components/Mascot';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { getStudentPackages } from '../api/client';
import type { ProgressState, StudentPackageCard } from '../api/types';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { StatusBadge } from '../components/StatusBadge';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
import styles from './StudentPackages.module.css';

const s = strings.pages.studentPackages;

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
      {card.solved_question_ids && (
        <label>
          {strings.journey.questions(card.solved_question_ids.length)}{' '}
          <progress max={3} value={card.solved_question_ids.length} />
        </label>
      )}
      <Link className={styles.cta} to={href}>
        {actionLabel(card.state)}
      </Link>
    </li>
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
      {flags?.journey && (
        <Link className={styles.cta} to={'/student/' + encodeURIComponent(id) + '/journey'}>
          {strings.journey.open} →
        </Link>
      )}
      {state.status === 'ready' && state.data.length > 0 && (
        <div>
          <strong>
            {strings.journey.completed(
              state.data.filter((p) => p.state === 'done').length,
              state.data.length,
            )}
          </strong>
          <progress
            style={{ width: '100%' }}
            aria-label={strings.journey.mission}
            max={state.data.length}
            value={state.data.filter((p) => p.state === 'done').length}
          />
        </div>
      )}
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}
      {state.status === 'ready' && state.data.length === 0 ? (
        <EmptyState title={s.empty}>{s.emptyHint}</EmptyState>
      ) : null}
      {state.status === 'ready' && state.data.length > 0 ? (
        <ul className={styles.list} aria-label={s.listLabel}>
          {state.data.map((card) => (
            <PackageCard key={card.package_id} studentId={id} card={card} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}
