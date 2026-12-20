import { useContext, useState } from 'react';
import { SchoolIdentity } from '../lib/schoolSession';
import { useSearchParams } from 'react-router-dom';
import { getHealth, getStudentPackages, getParentMessage } from '../api/client';
import styles from '../components/ParentMessagePreview.module.css';
import { ParentMessagePreview } from '../components/ParentMessagePreview';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { DEMO_PACKAGE_ID, DEMO_STUDENT_ID } from '../lib/demo';
import { strings } from '../lib/strings';

const copy = strings.pages.parentMessage;

function MessageForSelection({ packageId, studentId }: { packageId: string; studentId: string }) {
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

  return <ParentMessagePreview message={message} />;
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
  const [selected, choose] = useState('');
  const { state, retry } = useApi(() => getStudentPackages(studentId), [studentId]);
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  if (!state.data.length) return <EmptyState title={strings.journey.inboxEmpty} />;
  const id = state.data.some((p) => p.package_id === selected)
    ? selected
    : state.data[0].package_id;
  return (
    <>
      <label>
        {strings.journey.inbox}{' '}
        <select value={id} onChange={(e) => choose(e.target.value)}>
          {state.data.map((p) => (
            <option key={p.package_id} value={p.package_id}>
              {strings.subjects[p.subject]} · {p.topic} · {p.date}
            </option>
          ))}
        </select>
      </label>
      <MessageForSelection key={id} packageId={id} studentId={studentId} />
    </>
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
      <h1>{copy.title}</h1>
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
