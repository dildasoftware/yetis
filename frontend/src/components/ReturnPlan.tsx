import { useId, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getHealth, getReturnPlan, prepareReturnPackage } from '../api/client';
import type { ReturnPlanItem } from '../api/types';
import { useApi, type ApiState } from '../hooks/useApi';
import { DEMO_DATE } from '../lib/demo';
import { strings } from '../lib/strings';
import { ErrorState, LoadingState } from './StateViews';
import { LivePinField } from './LivePinField';
import { IconArrowRight, IconClose, IconHomework } from './Icons';
import styles from './ReturnPlan.module.css';

const t = strings.returnPlan;
type Props = { student: string; teacher?: boolean; endDate?: string };
const dates = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function usePackagePreparation(student: string, start: string, end: string) {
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
  return { busy, error, prepare, clearError: () => setError('') };
}

function Results({
  student,
  start,
  end,
  teacher,
  state,
  retry,
  compact,
  preparation,
}: {
  student: string;
  start: string;
  end: string;
  teacher: boolean;
  state: ApiState<ReturnPlanItem[]>;
  retry: () => void;
  compact: boolean;
  preparation: ReturnType<typeof usePackagePreparation>;
}) {
  const { busy, error, prepare } = preparation;
  if (state.status === 'loading') return <LoadingState label={t.loading} />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  return (
    <>
      <div className={styles.summary} role="status">
        <strong>{t.stepCount(state.data.length)}</strong>
        <span>
          {dates.formatRange(new Date(start + 'T12:00:00Z'), new Date(end + 'T12:00:00Z'))}
        </span>
      </div>
      {state.data.length === 0 ? (
        <p className={styles.empty}>{t.empty}</p>
      ) : (
        <ol className={styles.steps}>
          {(compact ? state.data.slice(0, 1) : state.data).map((item, i) => (
            <li key={item.outcome_id} data-level={item.level}>
              <span className={styles.number} aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <div className={styles.metadata}>
                  <b>{strings.subjects[item.subject]}</b>
                  <small>{item.outcome_id}</small>
                  <small className={styles.source} data-estimated={item.is_estimated}>
                    {item.is_estimated ? t.estimated : t.confirmed}
                  </small>
                </div>
                <p>{item.text}</p>
                {item.level === 2 ? (
                  <strong>{t.school}</strong>
                ) : item.package_id ? (
                  <Link
                    className={styles.action}
                    to={
                      (teacher
                        ? '/teacher/package/'
                        : '/student/' + encodeURIComponent(student) + '/package/') +
                      encodeURIComponent(item.package_id)
                    }
                  >
                    {teacher ? t.review : t.open} <IconArrowRight size={16} />
                  </Link>
                ) : teacher ? (
                  <button
                    className={styles.action}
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
      )}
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
  const [period, setPeriod] = useState({ start, end, request: 0 });
  const preparation = usePackagePreparation(student, period.start, period.end);
  const { state, retry } = useApi(
    () => getReturnPlan(student, period.start, period.end),
    [student, period.start, period.end, period.request],
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const errorId = useId();
  const [opened, setOpened] = useState(false);
  const [error, setError] = useState(false);
  function apply(e: FormEvent) {
    e.preventDefault();
    setError(start > end);
    if (start > end) return;
    preparation.clearError();
    setPeriod((previous) => ({ start, end, request: previous.request + 1 }));
    setOpened(true);
    dialog.current?.showModal();
  }
  const resultProps = {
    student,
    teacher,
    state,
    retry,
    preparation,
    start: period.start,
    end: period.end,
  };
  return (
    <>
      <form className={styles.dates} onSubmit={apply}>
        <label>
          {t.from}
          <input
            type="date"
            required
            value={start}
            aria-invalid={error || undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => {
              setStart(e.target.value);
              setError(false);
            }}
          />
        </label>
        <label>
          {t.to}
          <input
            type="date"
            required
            value={end}
            aria-invalid={error || undefined}
            aria-describedby={error ? errorId : undefined}
            onChange={(e) => {
              setEnd(e.target.value);
              setError(false);
            }}
          />
        </label>
        <button
          className={styles.apply}
          type="submit"
          aria-haspopup="dialog"
          disabled={Boolean(preparation.busy)}
        >
          {t.apply} <IconArrowRight size={17} />
        </button>
      </form>
      {error && (
        <p className={styles.validation} id={errorId} role="alert">
          {t.invalid}
        </p>
      )}
      <div className={styles.results}>
        <Results {...resultProps} compact={!teacher} />
      </div>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClose={() => setOpened(false)}
      >
        <div className={styles.dialogHeading}>
          <h2 id={titleId}>{t.detailTitle}</h2>
          <button
            type="button"
            className={styles.close}
            aria-label={t.close}
            onClick={() => dialog.current?.close()}
          >
            <IconClose />
          </button>
        </div>
        {opened && <Results {...resultProps} compact={false} />}
      </dialog>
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
      <header className={styles.header}>
        <span className={styles.emblem}>
          <IconHomework size={26} />
        </span>
        <div>
          <h2>{teacher ? t.teacherTitle : t.title}</h2>
          <p>{teacher ? t.lead : t.studentLead}</p>
        </div>
      </header>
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
