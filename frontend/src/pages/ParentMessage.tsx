import { useSearchParams } from 'react-router-dom';
import { getParentMessage } from '../api/client';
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

export default function ParentMessage() {
  const [params] = useSearchParams();
  const useDemoSelection =
    import.meta.env.VITE_USE_MOCKS === '1' && !params.has('package') && !params.has('student');
  const packageId = useDemoSelection ? DEMO_PACKAGE_ID : params.get('package')?.trim();
  const studentId = useDemoSelection ? DEMO_STUDENT_ID : params.get('student')?.trim();

  return (
    <section className={styles.page}>
      <h1>{copy.title}</h1>
      {packageId && studentId ? (
        <MessageForSelection packageId={packageId} studentId={studentId} />
      ) : (
        <EmptyState title={copy.missingSelection} />
      )}
    </section>
  );
}
