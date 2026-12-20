import styles from './Mascot.module.css';

interface MascotProps {
  size?: number;
  mood?: 'happy' | 'cheer';
  variant?: 'box' | 'lid';
}

/** "Kutu": kaçırılan ders saatinin kutusu. Hiç kızmaz; ipucu verir, sonunda kutlar. */
export function Mascot({ size = 120, mood = 'happy', variant = 'box' }: MascotProps) {
  if (variant === 'lid') {
    return (
      <svg
        className={styles.mascot}
        width={size}
        height={size}
        viewBox="0 0 120 120"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M18 68 q-12 -10 -8 -24" className={styles.line} />
        <path d="M102 68 q12 -10 8 -24" className={styles.line} />
        <rect x="20" y="24" width="80" height="76" rx="22" className={styles.lidBody} />
        <path
          d="M24 44 c0 -12 10 -20 22 -20 h28 c12 0 22 8 22 20 z"
          className={styles.lidTop}
        />
        <rect x="20" y="24" width="80" height="76" rx="22" className={styles.outline} />
        <circle cx="44" cy="60" r="6.5" className={styles.eye} />
        <circle cx="76" cy="60" r="6.5" className={styles.eye} />
        <circle cx="46" cy="58" r="2" fill="#ffffff" />
        <circle cx="78" cy="58" r="2" fill="#ffffff" />
        <path d="M48 76 q12 10 24 0" className={styles.lidSmile} />
      </svg>
    );
  }
  return (
    <svg
      className={styles.mascot}
      width={size}
      height={size * 1.03}
      viewBox="0 0 120 124"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M18 72 q-14 -4 -12 -18" className={styles.line} />
      <path d="M102 60 q16 -10 10 -26" className={styles.line} />
      <rect x="18" y="22" width="84" height="84" rx="24" className={styles.body} />
      <path
        d="M18 60 h84 v22 a24 24 0 0 1 -24 24 h-36 a24 24 0 0 1 -24 -24 z"
        className={styles.fill}
      />
      <rect x="18" y="22" width="84" height="84" rx="24" className={styles.outline} />
      {mood === 'cheer' ? (
        <>
          <path d="M38 50 q8 -8 16 0" className={styles.line} />
          <path d="M66 50 q8 -8 16 0" className={styles.line} />
        </>
      ) : (
        <>
          <circle cx="46" cy="48" r="7" className={styles.eye} />
          <circle cx="74" cy="48" r="7" className={styles.eye} />
        </>
      )}
      <path d="M50 70 q10 9 20 0" className={styles.smile} />
    </svg>
  );
}
