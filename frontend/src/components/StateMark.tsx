import type { ProgressState } from '../api/types';
import styles from './StateMark.module.css';

interface StateMarkProps {
  state: ProgressState;
  size?: number;
}

/**
 * Durum dili, renksiz de okunur: başlamadı kesik kutu, devam yarım dolu, yetişti dolu + tik,
 * takıldı kalın çerçeve + ünlem. Logodaki "dolan kutu" ile aynı fikir.
 */
export function StateMark({ state, size = 40 }: StateMarkProps) {
  return (
    <svg
      className={styles.mark}
      data-state={state}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      {state === 'in_progress' ? (
        <path d="M4 20 h32 v7 a9 9 0 0 1 -9 9 h-14 a9 9 0 0 1 -9 -9 z" className={styles.fill} />
      ) : null}
      {state === 'done' ? (
        <rect x="4" y="4" width="32" height="32" rx="9" className={styles.fill} />
      ) : null}
      <rect x="4" y="4" width="32" height="32" rx="9" className={styles.frame} />
      {state === 'done' ? <path d="M12 21 l6 6 l11 -13" className={styles.tick} /> : null}
      {state === 'stuck' ? (
        <>
          <path d="M20 11 v12" className={styles.bang} />
          <circle cx="20" cy="29" r="2.4" className={styles.dot} />
        </>
      ) : null}
    </svg>
  );
}
