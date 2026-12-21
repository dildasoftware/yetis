import { useState, type FormEvent } from 'react';
import { getFamilyMessages, sendFamilyMessage } from '../api/client';
import type { FamilyMessageItem } from '../api/types';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
import styles from './FamilyMessageThread.module.css';

const m = strings.pages.parentMessage.messaging;
const MAX_CHARS = 500;
const MIN_CHARS = 2;

const CLOCK = new Intl.DateTimeFormat('tr-TR', { dateStyle: 'short', timeStyle: 'short' });

export function FamilyMessageThread({
  studentId,
  packageId,
  canSend,
}: {
  studentId: string;
  packageId?: string;
  canSend: boolean;
}) {
  const { state } = useApi(() => getFamilyMessages(studentId), [studentId]);
  const [created, setCreated] = useState<FamilyMessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<'sent' | 'tooShort' | 'failed' | null>(null);

  if (state.status !== 'ready') return null;

  const existingIds = new Set(created.map((item) => item.id));
  const messages = [...created, ...state.data.filter((item) => !existingIds.has(item.id))];

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (trimmed.length < MIN_CHARS) {
      setFeedback('tooShort');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const saved = await sendFamilyMessage(studentId, trimmed, packageId);
      setCreated((prev) => [saved, ...prev]);
      setDraft('');
      setFeedback('sent');
    } catch {
      setFeedback('failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.card} aria-labelledby="family-message-title">
      <div className={styles.head}>
        <h2 id="family-message-title" className={styles.title}>
          {m.title}
        </h2>
        <p className={styles.lead}>{m.lead}</p>
      </div>

      {canSend ? (
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.starters} role="group" aria-label={m.title}>
            {m.quickStarters.map((starter) => (
              <button
                key={starter}
                type="button"
                className={styles.starterBtn}
                onClick={() => {
                  setDraft(starter);
                  setFeedback(null);
                }}
              >
                {starter}
              </button>
            ))}
          </div>

          <textarea
            className={styles.textarea}
            aria-label={m.title}
            placeholder={m.placeholder}
            rows={3}
            maxLength={MAX_CHARS}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (feedback) setFeedback(null);
            }}
          />

          <div className={styles.formFooter}>
            <span className={styles.hint}>
              {m.noReasonHint} · {m.charCount(draft.length, MAX_CHARS)}
            </span>
            <button type="submit" className={styles.sendBtn} disabled={busy}>
              {busy ? m.sending : m.send}
            </button>
          </div>

          {feedback === 'sent' && (
            <p className={styles.success} role="status">
              {m.sent}
            </p>
          )}
          {feedback === 'tooShort' && (
            <p className={styles.error} role="alert">
              {m.tooShort}
            </p>
          )}
          {feedback === 'failed' && (
            <p className={styles.error} role="alert">
              {m.failed}
            </p>
          )}
        </form>
      ) : (
        <p className={styles.hint}>{m.loginToMessage}</p>
      )}

      <div className={styles.history}>
        <h3 className={styles.historyTitle}>{m.historyTitle}</h3>
        {messages.length === 0 ? (
          <p className={styles.empty}>{m.historyEmpty}</p>
        ) : (
          <ul className={styles.list}>
            {messages.map((item) => (
              <li key={item.id} className={styles.item} data-role={item.sender_role}>
                <div className={styles.itemMeta}>
                  <span className={styles.rolePill} data-role={item.sender_role}>
                    {item.sender_role === 'parent' ? m.roleParent : m.roleTeacher}
                  </span>
                  <time dateTime={new Date(item.created * 1000).toISOString()}>
                    {CLOCK.format(item.created * 1000)}
                  </time>
                </div>
                <p className={styles.itemBody}>{item.body}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
