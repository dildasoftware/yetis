import type { ReactNode } from 'react';
import { ApiError } from '../api/client';
import { errorText } from '../lib/errors';
import { strings } from '../lib/strings';
import styles from './StateViews.module.css';

export function LoadingState({ label = strings.states.loading }: { label?: string }) {
  return (
    <div className={styles.box} role="status" aria-live="polite">
      <span className={styles.spinner} aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

interface EmptyStateProps {
  title?: string;
  children?: ReactNode;
}

export function EmptyState({ title = strings.states.emptyTitle, children }: EmptyStateProps) {
  return (
    <div className={`${styles.box} ${styles.empty}`}>
      <span className={styles.emptyMark} aria-hidden="true" />
      <p className={styles.title}>{title}</p>
      {children}
    </div>
  );
}

interface ErrorStateProps {
  error: ApiError;
  onRetry?: () => void;
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const text = errorText(error);
  return (
    <div className={`${styles.box} ${styles.error}`} role="alert" data-code={error.code}>
      <span className={styles.errorMark} aria-hidden="true">
        !
      </span>
      <p className={styles.title}>{text.title}</p>
      <p className={styles.action}>{text.action}</p>
      {onRetry ? (
        <button type="button" className={styles.retry} onClick={onRetry}>
          {strings.states.retry}
        </button>
      ) : null}
    </div>
  );
}
