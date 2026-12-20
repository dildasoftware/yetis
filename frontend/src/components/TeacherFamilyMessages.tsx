import { useState, type FormEvent } from 'react';
import { getAllFamilyMessages, sendFamilyMessage } from '../api/client';
import type { FamilyMessageItem, Student } from '../api/types';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
import styles from './TeacherFamilyMessages.module.css';

const t = strings.pages.dashboard.familyMessages;
const CLOCK = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short' });

export function TeacherFamilyMessages({ students }: { students: Student[] }) {
  const { state } = useApi(getAllFamilyMessages, []);
  const [created, setCreated] = useState<FamilyMessageItem[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (state.status !== 'ready') return null;

  const existingIds = new Set(created.map((item) => item.id));
  const messages = [...created, ...state.data.filter((item) => !existingIds.has(item.id))];
  const targetStudent =
    selectedStudent || messages[0]?.student_id || students[0]?.id || '';

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!targetStudent || trimmed.length < 2) return;
    setBusy(true);
    setError('');
    try {
      const saved = await sendFamilyMessage(targetStudent, trimmed);
      setCreated((prev) => [saved, ...prev]);
      setDraft('');
    } catch {
      setError(t.replyFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="teacher-family-messages-title">
      <div className={styles.head}>
        <h2 id="teacher-family-messages-title" className={styles.title}>
          {t.title}
        </h2>
        <p className={styles.lead}>{t.lead}</p>
      </div>

      {messages.length === 0 ? (
        <p className={styles.empty}>{t.empty}</p>
      ) : (
        <ul className={styles.list}>
          {messages.map((item) => (
            <li key={item.id} className={styles.item} data-role={item.sender_role}>
              <div className={styles.meta}>
                <strong>{item.student_name}</strong>
                <span className={styles.rolePill} data-role={item.sender_role}>
                  {item.sender_role === 'parent' ? t.fromParent : t.fromTeacher}
                </span>
              </div>
              <p className={styles.body}>{item.body}</p>
              <time className={styles.time} dateTime={new Date(item.created * 1000).toISOString()}>
                {CLOCK.format(item.created * 1000)}
              </time>
            </li>
          ))}
        </ul>
      )}

      {students.length > 0 && (
        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.field}>
            <span>{t.studentSelect}</span>
            <select
              value={targetStudent}
              onChange={(event) => setSelectedStudent(event.target.value)}
            >
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.display_name}
                </option>
              ))}
            </select>
          </label>
          <textarea
            className={styles.textarea}
            aria-label={t.replyPlaceholder}
            placeholder={t.replyPlaceholder}
            rows={2}
            maxLength={500}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className={styles.sendBtn} disabled={busy || draft.trim().length < 2}>
            {busy ? t.replySending : t.replySend}
          </button>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
