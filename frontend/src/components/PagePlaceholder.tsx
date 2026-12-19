import type { ReactNode } from 'react';
import { strings } from '../lib/strings';
import styles from './PagePlaceholder.module.css';

interface PagePlaceholderProps {
  title: string;
  children?: ReactNode;
}

/** İskelet aşamasında her ekranın başlığı; ekran görevleri (T-16, T-17 ...) içini doldurur. */
export function PagePlaceholder({ title, children }: PagePlaceholderProps) {
  return (
    <section className={styles.page} aria-labelledby="page-title">
      <h1 id="page-title" className={styles.title}>
        {title}
      </h1>
      {children ?? <p className={styles.note}>{strings.pages.placeholder}</p>}
    </section>
  );
}
