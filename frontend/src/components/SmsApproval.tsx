import { useState } from 'react';
import {
  ApiError,
  enrollTeacher,
  getSchoolSession,
  loginTeacher,
  logoutTeacher,
  recordSms,
  getSmsHistory,
  getMissed,
  getParentMessage,
  type Delivery,
} from '../api/client';
import type { Package } from '../api/types';
import { DEMO_CLASS_ID } from '../lib/demo';
import { strings } from '../lib/strings';
import { useApi } from '../hooks/useApi';
import { ErrorState, LoadingState } from './StateViews';
import styles from '../pages/PackageReview.module.css';

import phone from './ParentMessagePreview.module.css';
const s = strings.journey;
const clock = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
function History({ revision }: { revision: number }) {
  const { state, retry } = useApi(getSmsHistory, [revision]);
  return (
    <section>
      <h3>{s.history}</h3>
      {state.status === 'loading' && <LoadingState />}
      {state.status === 'error' && <ErrorState error={state.error} onRetry={retry} />}
      {state.status === 'ready' &&
        (state.data.length ? (
          <ol className={phone.history}>
            {state.data.map((item) => (
              <li key={item.package_id + ':' + item.student_id}>
                <strong>
                  {clock.format(item.created * 1000)} · {item.student_id}
                </strong>
                <p>{item.text}</p>
                <small>{s.simulated}</small>
              </li>
            ))}
          </ol>
        ) : (
          <p>{s.noHistory}</p>
        ))}
    </section>
  );
}
function failure(error: unknown) {
  return error instanceof ApiError ? error.message : strings.errors.NETWORK_ERROR.title;
}
function Receipt({ pkg, id, onRecord }: { pkg: Package; id: string; onRecord: () => void }) {
  const { state, retry } = useApi(() => getParentMessage(pkg.id, id), [pkg.id, id]);
  const [receipt, setReceipt] = useState<(Delivery & { duplicate: boolean }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  async function submit() {
    setBusy(true);
    setError('');
    try {
      setReceipt(await recordSms(pkg.id, id));
      onRecord();
    } catch (e) {
      setError(failure(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={phone.actions}>
      <div className={phone.preview}>
        <div className={phone.phone}>
          <header className={phone.sender}>
            <strong>{s.sender}</strong>
            {receipt && (
              <time dateTime={new Date(receipt.created * 1000).toISOString()}>
                {clock.format(receipt.created * 1000)}
              </time>
            )}
          </header>
          <p className={phone.bubble}>{receipt?.text ?? state.data.text}</p>
        </div>
      </div>
      {receipt && (
        <p className={phone.receipt} role="status">
          {s.simulated}
          {receipt.duplicate && ' · ' + s.duplicate}
        </p>
      )}
      {!receipt && <small>{s.previewNote}</small>}
      {state.data.acknowledged_at && (
        <p className={phone.receipt}>
          {strings.pages.parentMessage.teacherReceipt}{' '}
          <time dateTime={new Date(state.data.acknowledged_at * 1000).toISOString()}>
            {clock.format(state.data.acknowledged_at * 1000)}
          </time>
        </p>
      )}
      <button type="button" className={styles.primary} disabled={busy} onClick={submit}>
        {s.record}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
function Recipients({ pkg, onRecord }: { pkg: Package; onRecord: () => void }) {
  const { state, retry } = useApi(() => getMissed(DEMO_CLASS_ID, pkg.date), [pkg.date]);
  const [choice, setChoice] = useState('');
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  const absent =
    state.data.slots.find((slot) => slot.slot_id === pkg.slot_id)?.absent_students ?? [];
  const students = pkg.id.startsWith('RP-')
    ? absent.filter(
        (s) => pkg.id === `RP-${pkg.date}-${pkg.slot_id}-${pkg.match.outcome_id}-${s.id}`,
      )
    : absent;
  if (!students.length) return <p>{strings.pages.parentMessage.empty}</p>;
  const id = choice || students[0].id;
  return (
    <>
      <label className={styles.field}>
        {s.recipient}{' '}
        <select value={id} onChange={(e) => setChoice(e.target.value)}>
          {students.map((student) => (
            <option key={student.id} value={student.id}>
              {student.display_name}
            </option>
          ))}
        </select>
      </label>
      <Receipt key={pkg.id + id} pkg={pkg} id={id} onRecord={onRecord} />
    </>
  );
}
export function SmsApproval({ pkg }: { pkg: Package }) {
  const [revision, setRevision] = useState(0);
  const { state, retry } = useApi(getSchoolSession, []);
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  const session = state.data;
  async function submit() {
    setBusy(true);
    setError('');
    try {
      if (session.role === 'teacher') await logoutTeacher();
      else {
        if (session.setup) await enrollTeacher(pin);
        await loginTeacher(pin);
      }
      retry();
    } catch (e) {
      setError(failure(e));
    } finally {
      setPin('');
      setBusy(false);
    }
  }
  return (
    <section className={styles.card}>
      <h2>{s.sms}</h2>
      {session.role === 'teacher' && (
        <>
          <Recipients pkg={pkg} onRecord={() => setRevision((n) => n + 1)} />
          <History revision={revision} />
        </>
      )}
      <form
        className={phone.actions}
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {session.role !== 'teacher' && (
          <label className={styles.field}>
            {s.pin}{' '}
            <input
              type="password"
              required
              minLength={6}
              maxLength={128}
              autoComplete={session.setup ? 'new-password' : 'current-password'}
              value={pin}
              onChange={(e) => setPin(e.target.value)}
            />
          </label>
        )}
        <button type="submit" className={styles.secondary} disabled={busy}>
          {session.role === 'teacher' ? s.signOut : session.setup ? s.setupPin : s.login}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
