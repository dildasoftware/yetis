import { useContext, useState } from 'react';
import { SchoolIdentity } from '../lib/schoolSession';
import { useSearchParams } from 'react-router-dom';
import {
  acknowledgeParentMessage,
  getHealth,
  getStudentPackages,
  getParentMessage,
} from '../api/client';
import { FamilyMessageThread } from '../components/FamilyMessageThread';
import { FamilyOverviewPanel } from '../components/FamilyOverviewPanel';
import { Mascot } from '../components/Mascot';
import { formatLongDate } from '../lib/demo';
import panel from './FamilyInbox.module.css';
import styles from '../components/ParentMessagePreview.module.css';
import { ParentMessagePreview } from '../components/ParentMessagePreview';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { DEMO_PACKAGE_ID, DEMO_STUDENT_ID } from '../lib/demo';
import { strings } from '../lib/strings';

const copy = strings.pages.parentMessage;

function MessageForSelection({
  packageId,
  studentId,
  family = false,
}: {
  packageId: string;
  studentId: string;
  family?: boolean;
}) {
  const [stamp, setStamp] = useState<number>();
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const { state, retry } = useApi(
    () => getParentMessage(packageId, studentId),
    [packageId, studentId],
  );

  if (state.status === 'loading') return <LoadingState label={copy.loading} />;
  if (state.status === 'error') {
    return state.error.code === 'NOT_FOUND' || state.error.status === 404 ? (
      <EmptyState title={copy.empty} />
    ) : (
      <ErrorState error={state.error} onRetry={retry} />
    );
  }

  const message = state.data;
  if (
    message?.package_id !== packageId ||
    message.student_id !== studentId ||
    !message.text.trim()
  ) {
    return <EmptyState title={copy.empty} />;
  }

  if (!family) return <ParentMessagePreview message={message} />;
  const received = stamp ?? message.acknowledged_at;
  async function send() {
    setSending(true);
    setFailed(false);
    try {
      setStamp((await acknowledgeParentMessage(packageId)).acknowledged_at);
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }
  return (
    <section className={panel.card}>
      <h2>{copy.message}</h2>
      <p className={panel.schoolMessage}>{message.text}</p>
      <div className={panel.reply}>
        <h3>{copy.reply}</h3>
        <p>{copy.replyText}</p>
        {received ? (
          <p className={panel.success} role="status">
            ✓ {copy.receipt}{' '}
            <time dateTime={new Date(received * 1000).toISOString()}>
              {new Date(received * 1000).toLocaleString('tr-TR')}
            </time>
          </p>
        ) : (
          <button type="button" disabled={sending} onClick={send}>
            {sending ? copy.sending : copy.sendReply}
          </button>
        )}
        {failed && <p role="alert">{copy.failed}</p>}
      </div>
    </section>
  );
}

function DemoFamily() {
  const { state, retry } = useApi(getHealth, []);
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  return state.data.mode === 'DEMO' ? (
    <FamilyInbox />
  ) : (
    <EmptyState title={strings.journey.familyLogin} />
  );
}
function FamilyInbox({ studentId = DEMO_STUDENT_ID }: { studentId?: string }) {
  const identity = useContext(SchoolIdentity);
  const [selected, choose] = useState('');
  const { state, retry } = useApi(() => getStudentPackages(studentId), [studentId]);
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  const card = state.data.find((p) => p.package_id === selected) ?? state.data[0];
  const id = card?.package_id;
  const questions = Object.values(card?.question_states ?? {});
  const done = questions.filter((state) => state === 'done').length;
  const family = identity?.role === 'parent' && import.meta.env.VITE_USE_MOCKS !== '1';
  const canSendMessage = family || import.meta.env.VITE_USE_MOCKS === '1';
  return (
    <div className={panel.stack}>
      <FamilyOverviewPanel studentId={studentId} />
      {card && id ? (
        <div className={panel.grid}>
          <section className={panel.card}>
            <label className={panel.select}>
              {strings.journey.inbox}{' '}
              <select value={id} onChange={(e) => choose(e.target.value)}>
                {state.data.map((p) => (
                  <option key={p.package_id} value={p.package_id}>
                    {strings.subjects[p.subject]} · {p.topic} · {formatLongDate(p.date)}
                  </option>
                ))}
              </select>
            </label>
            <div className={panel.lesson}>
              <p className={panel.subject}>{strings.subjects[card.subject]}</p>
              <h2>{card.topic}</h2>
              <p>{formatLongDate(card.date)}</p>
            </div>
            <h3>{copy.lesson}</h3>
            <strong className={panel.state}>{strings.status.progress[card.state]}</strong>
            {questions.length > 0 && (
              <div className={panel.progress}>
                <span>{copy.questions(done, questions.length)}</span>
                <progress
                  aria-label={copy.questions(done, questions.length)}
                  value={done}
                  max={questions.length}
                />
              </div>
            )}
            <p>{copy.support[card.state]}</p>
          </section>
          <MessageForSelection
            key={id + studentId}
            packageId={id}
            studentId={studentId}
            family={family}
          />
        </div>
      ) : (
        <EmptyState title={strings.journey.inboxEmpty} />
      )}
      <FamilyMessageThread studentId={studentId} packageId={id} canSend={canSendMessage} />
    </div>
  );
}

export default function ParentMessage() {
  const identity = useContext(SchoolIdentity);
  const [params] = useSearchParams();
  const useDemoSelection =
    import.meta.env.VITE_USE_MOCKS === '1' && !params.has('package') && !params.has('student');
  const packageId = useDemoSelection ? DEMO_PACKAGE_ID : params.get('package')?.trim();
  const studentId = useDemoSelection ? DEMO_STUDENT_ID : params.get('student')?.trim();

  return (
    <section className={styles.page}>
      <header className={panel.hero}>
        <div>
          <h1>{copy.title}</h1>
          <p>{copy.intro}</p>
        </div>
        <span aria-hidden="true">
          <Mascot size={78} variant="turtle" />
        </span>
      </header>
      {identity?.role === 'parent' && identity.student_id ? (
        <FamilyInbox studentId={identity.student_id} />
      ) : packageId && studentId ? (
        <MessageForSelection packageId={packageId} studentId={studentId} />
      ) : params.has('student') || params.has('package') ? (
        <EmptyState title={copy.missingSelection} />
      ) : (
        <DemoFamily />
      )}
    </section>
  );
}
