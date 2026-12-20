import { matlabEmbedUrl, type MathLabItem } from '../lib/matlab';
import { strings } from '../lib/strings';
import styles from './MathLabFrame.module.css';

const labStrings = strings.pages.studentLab;

export function MathLabFrame({ lab }: { lab: MathLabItem }) {
  const src = matlabEmbedUrl(lab.file, lab.step);

  if (!src) {
    return (
      <div className={styles.fallback} role="status">
        {labStrings.frameUnavailable}
      </div>
    );
  }

  return (
    <section className={styles.wrapper} aria-label={lab.title}>
      <div className={styles.toolbar}>
        <div className={styles.meta}>
          <h2 className={styles.title}>{lab.title}</h2>
          <p className={styles.summary}>{lab.summary}</p>
        </div>
        <div className={styles.badges}>
          <span className={lab.offline ? styles.offlinePill : styles.interactivePill}>
            {lab.offline ? labStrings.offlineBadge : labStrings.mathBadge}
          </span>
          <span className={styles.gradeTag}>
            {lab.theme} · {lab.grade}
          </span>
          <a className={styles.fullscreenLink} href={src} target="_blank" rel="noopener noreferrer">
            {labStrings.openFullscreen} ↗
          </a>
        </div>
      </div>

      <div className={styles.viewport}>
        <iframe
          className={styles.frame}
          src={src}
          title={lab.title}
          allowFullScreen
          loading="lazy"
        />
      </div>
    </section>
  );
}
