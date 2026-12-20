import type { ProgressState } from '../api/types';
import styles from './StateMark.module.css';

interface StateMarkProps {
  state: ProgressState | 'guidance';
  size?: number;
  /** light: açık zemin, dark: koyu lacivert kart, vivid: dolu yeşil/turuncu/mor KPI kartı. */
  surface?: 'light' | 'dark' | 'vivid';
}

/**
 * Durum dili, renksiz de okunur: başlamadı kesik kutu, devam yarım dolu, yetişti dolu + tik,
 * takıldı kalın çerçeve + ünlem, rehberlikte çapraz çizgili kutu.
 */
export function StateMark({ state, size = 40, surface = 'light' }: StateMarkProps) {
  const patternId = `guidance-stripe-${surface}-${size}`;
  const stripeBg = surface === 'dark' ? '#362f78' : surface === 'vivid' ? '#ffffff' : '#ede9fe';
  const stripeFg = surface === 'dark' ? '#c4b5fd' : '#6d28d9';
  return (
    <svg
      className={styles.mark}
      data-state={state}
      data-surface={surface}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      {state === 'guidance' ? (
        <defs>
          <pattern
            id={patternId}
            width="8"
            height="8"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <rect width="8" height="8" fill={stripeBg} />
            <rect width="3.5" height="8" fill={stripeFg} />
          </pattern>
        </defs>
      ) : null}
      {state === 'in_progress' ? (
        <path d="M4 20 h32 v7 a9 9 0 0 1 -9 9 h-14 a9 9 0 0 1 -9 -9 z" className={styles.fill} />
      ) : null}
      {state === 'done' ? (
        <rect x="4" y="4" width="32" height="32" rx="9" className={styles.fill} />
      ) : null}
      {state === 'stuck' && surface === 'vivid' ? (
        <rect x="4" y="4" width="32" height="32" rx="9" className={styles.vividBg} />
      ) : null}
      {state === 'guidance' ? (
        <rect x="4" y="4" width="32" height="32" rx="9" fill={`url(#${patternId})`} />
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
