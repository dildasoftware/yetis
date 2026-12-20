import { useState, type FormEvent } from 'react';
import { ApiError, getClass, request } from '../api/client';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { DEMO_CLASS_ID } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './Login.module.css';

const s = strings.login;
export default function Invitations() {
  const { state, retry } = useApi(() => getClass(DEMO_CLASS_ID), []);
  const [receipt, setReceipt] = useState<{ code: string; student: string; role: string } | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const student = String(fields.get('student'));
    const role = String(fields.get('role'));
    setBusy(true);
    setError('');
    setReceipt(null);
    try {
      const result = await request<{ invite: string }>('POST', '/auth/invites', {
        student_id: student,
        role,
      });
      setReceipt({
        code: result.invite,
        student,
        role: role === 'student' ? s.inviteStudent : s.inviteParent,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : s.offline);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.panel}>
      <h1>{s.inviteTitle}</h1>
      <p>{s.inviteHelp}</p>
      {state.status === 'loading' ? (
        <LoadingState />
      ) : state.status === 'error' ? (
        <ErrorState error={state.error} onRetry={retry} />
      ) : (
        <form
          onSubmit={submit}
          onChange={() => {
            setReceipt(null);
            setError('');
          }}
        >
          <fieldset disabled={busy} className={styles.inviteFields}>
            <label>
              {s.inviteStudent}
              <select name="student" required>
                {state.data.students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.display_name} · {student.id}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {s.inviteRole}
              <select name="role">
                <option value="student">{s.inviteStudent}</option>
                <option value="parent">{s.inviteParent}</option>
              </select>
            </label>
            <button className={styles.submit}>{s.issue}</button>
          </fieldset>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      {receipt && (
        <div className={styles.inviteReceipt} role="status">
          <strong>
            {receipt.role} · {receipt.student}
          </strong>
          <p>
            {s.inviteLabel} <code>{receipt.code}</code>
          </p>
          <small>{s.issued}</small>
        </div>
      )}
    </section>
  );
}
