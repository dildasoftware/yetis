import { getHealth } from '../api/client';
import type { Mode, HealthResponse } from '../api/types';
import { useApi, type ApiState } from '../hooks/useApi';
import { strings } from '../lib/strings';
import styles from './ModeBadge.module.css';

const LABELS: Record<Mode, string> = { LIVE: strings.mode.live, DEMO: strings.mode.demo };

/** Sağ üstte, jüri neyin canlı neyin kayıtlı olduğunu her an görsün diye /health'ten okunur. */
export function ModeBadge() {
  return <ModeIndicator state={useApi(getHealth, []).state} />;
}
export function ModeIndicator({ state }: { state: ApiState<HealthResponse> }) {
  if (state.status === 'loading') return null;
  const mode = state.status === 'ready' ? state.data.mode : null;
  const label = mode ? LABELS[mode] : strings.mode.unknown;
  return (
    <span className={`${styles.badge} ${styles[mode ?? 'UNKNOWN']}`} data-mode={mode ?? 'UNKNOWN'}>
      <span className={styles.dot} aria-hidden="true" />
      <span className="visually-hidden">{strings.mode.label}: </span>
      {label}
    </span>
  );
}
