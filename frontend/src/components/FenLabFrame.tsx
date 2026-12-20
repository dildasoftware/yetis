import { fenlabEmbedUrl, type FenLabExperiment } from '../lib/fenlab';
import { strings } from '../lib/strings';
import styles from './FenLabFrame.module.css';

const labStrings = strings.pages.studentLab;

export function FenLabFrame({ experiment }: { experiment: FenLabExperiment }) {
  const src = fenlabEmbedUrl(experiment.file);

  if (!src) {
    return (
      <div className={styles.fallback} role="status">
        {labStrings.frameUnavailable}
      </div>
    );
  }

  return (
    <section className={styles.wrapper} aria-label={experiment.title}>
      <div className={styles.toolbar}>
        <div className={styles.meta}>
          <h2 className={styles.title}>{experiment.title}</h2>
          <p className={styles.summary}>{experiment.summary}</p>
        </div>
        <div className={styles.badges}>
          <span className={styles.offlinePill}>{labStrings.offlineBadge}</span>
          <span className={styles.gradeTag}>{experiment.grade}</span>
          <a className={styles.fullscreenLink} href={src} target="_blank" rel="noopener noreferrer">
            {labStrings.openFullscreen} ↗
          </a>
        </div>
      </div>

      <div className={styles.viewport}>
        <iframe
          className={styles.frame}
          src={src}
          title={experiment.title}
          allowFullScreen
          loading="lazy"
        />
      </div>
    </section>
  );
}
