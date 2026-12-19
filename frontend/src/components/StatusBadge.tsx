import { statusStyle, type StatusKind } from '../lib/status';
import styles from './StatusBadge.module.css';

interface StatusBadgeProps {
  kind: StatusKind;
  /** Etiketin yanına eklenecek ayrıntı, ör. takılınan soru. */
  detail?: string;
  size?: 'sm' | 'md';
}

/** Durumu renk + şekil + sözle gösterir; renk tek başına bilgi taşımaz. */
export function StatusBadge({ kind, detail, size = 'md' }: StatusBadgeProps) {
  const style = statusStyle(kind);
  return (
    <span
      className={`${styles.badge} ${styles[style.tone]} ${styles[size]}`}
      data-shape={style.shape}
      data-kind={kind}
    >
      <span className={`${styles.mark} ${styles[style.shape]}`} aria-hidden="true">
        {style.mark}
      </span>
      <span>{style.label}</span>
      {detail ? <span className={styles.detail}>· {detail}</span> : null}
    </span>
  );
}
