import styles from './Logo.module.css';

interface LogoProps {
  /** Kutunun dolu oranı, 0–1. Kaçırılan ders telafi oldukça dolar. */
  fill?: number;
  size?: number;
  withName?: boolean;
  name?: string;
}

const BOX = 46;
const TOP = 3;

export function Logo({ fill, size = 40, withName = false, name }: LogoProps) {
  if (fill === undefined) {
    return (
      <span className={styles.logo}>
        <img src="/favicon.svg?v=book" width={size} height={size} alt="" />
        {withName && name ? <span className={styles.name}>{name}</span> : null}
      </span>
    );
  }
  const ratio = Math.min(1, Math.max(0, fill));
  const fillHeight = BOX * ratio;
  return (
    <span className={styles.logo}>
      <svg width={size} height={size} viewBox="0 0 52 52" aria-hidden="true" focusable="false">
        <rect x="3" y="3" width="46" height="46" rx="13" className={styles.box} />
        <rect
          x="3"
          y={TOP + BOX - fillHeight}
          width="46"
          height={fillHeight}
          className={styles.fill}
        />
        <rect x="3" y="3" width="46" height="46" rx="13" className={styles.outline} />
        <path d="M15 27 l7 7 l14 -15" className={styles.check} />
      </svg>
      {withName && name ? <span className={styles.name}>{name}</span> : null}
    </span>
  );
}
