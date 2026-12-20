import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getHealth, getReturnPlan, prepareReturnPackage } from '../api/client';
import { useApi } from '../hooks/useApi';
import { DEMO_DATE } from '../lib/demo';
import { strings } from '../lib/strings';
import { ErrorState, LoadingState } from './StateViews';
import { LivePinField } from './LivePinField';
import styles from './ReturnPlan.module.css';

const t = strings.returnPlan;
type Props = { student: string; teacher?: boolean; endDate?: string };

function Results({
  student,
  start,
  end,
  teacher,
}: {
  student: string;
  start: string;
  end: string;
  teacher: boolean;
}) {
  const { state, retry } = useApi(() => getReturnPlan(student, start, end), [student, start, end]);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();
  async function prepare(outcome: string) {
    setBusy(outcome);
    setError('');
    try {
      const result = await prepareReturnPackage(student, outcome, start, end);
      navigate('/teacher/package/' + encodeURIComponent(result.package_id));
    } catch {
      setError(t.prepareError);
    } finally {
      setBusy('');
    }
  }
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  if (!state.data.length) return <p role="status">{t.empty}</p>;
  return (
    <>
      <p role="status">{t.resultCount(state.data.length)}</p>
      <ol className={styles.steps}>
        {state.data.map((item, i) => (
          <li key={item.outcome_id} data-level={item.level}>
            <span className={styles.number} aria-hidden="true">
              {i + 1}
            </span>
            <div>
              <small>
                {strings.subjects[item.subject]} · {item.outcome_id} ·{' '}
                {item.is_estimated ? t.estimated : t.confirmed}
              </small>
              <p>{item.text}</p>
              {item.level === 2 ? (
                <strong>{t.school}</strong>
              ) : item.package_id ? (
                <Link
                  to={
                    (teacher
                      ? '/teacher/package/'
                      : '/student/' + encodeURIComponent(student) + '/package/') +
                    encodeURIComponent(item.package_id)
                  }
                >
                  {teacher ? t.review : t.open}
                </Link>
              ) : teacher ? (
                <button
                  type="button"
                  disabled={Boolean(busy)}
                  onClick={() => void prepare(item.outcome_id)}
                >
                  {busy === item.outcome_id ? t.preparing : t.prepare}
                </button>
              ) : (
                <strong>{t.waiting}</strong>
              )}
            </div>
          </li>
        ))}
      </ol>
      {error && <p role="alert">{error}</p>}
    </>
  );
}

function Period({ student, teacher = false, endDate }: Props & { endDate: string }) {
  const [end, setEnd] = useState(endDate);
  const [start, setStart] = useState(() => {
    const day = new Date(endDate + 'T12:00:00Z');
    day.setUTCDate(day.getUTCDate() - 34);
    return day.toISOString().slice(0, 10);
  });
  const [period, setPeriod] = useState({ start, end, revision: 0 });
  const [error, setError] = useState(false);
  function apply(e: FormEvent) {
    e.preventDefault();
    setError(start > end);
    if (start <= end) setPeriod((last) => ({ start, end, revision: last.revision + 1 }));
  }
  return (
    <>
      <p>{t.lead}</p>
      <form className={styles.dates} onSubmit={apply}>
        <label>
          {t.from}
          <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label>
          {t.to}
          <input type="date" required value={end} onChange={(e) => setEnd(e.target.value)} />
        </label>
        <button>{t.apply}</button>
      </form>
      {error && <p role="alert">{t.invalid}</p>}
      <Results
        key={period.revision}
        student={student}
        teacher={teacher}
        start={period.start}
        end={period.end}
      />
    </>
  );
}

export function ReturnPlan({ student, teacher = false, endDate }: Props) {
  const { state, retry } = useApi(getHealth, []);
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  return (
    <section className={styles.panel} aria-label={teacher ? t.teacherTitle : t.title}>
      <h2>{teacher ? t.teacherTitle : t.title}</h2>
      {state.status === 'loading' ? (
        <LoadingState />
      ) : state.status === 'error' ? (
        <ErrorState error={state.error} onRetry={retry} />
      ) : (
        <>
          {teacher && state.data.mode === 'LIVE' && <LivePinField />}
          <Period
            key={student + (endDate ?? '')}
            student={student}
            teacher={teacher}
            endDate={endDate ?? (state.data.mode === 'DEMO' ? DEMO_DATE : localDate)}
          />
        </>
      )}
    </section>
  );
}
