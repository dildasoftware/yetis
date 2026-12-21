import { strings } from '../lib/strings';
import styles from './SkillIslandFrame.module.css';

const GAME_SRC = '/games/beceri-adasi.html';
const g = strings.pages.studentPackages.game;

export function SkillIslandFrame() {
  return (
    <section className={styles.wrapper} aria-labelledby="skill-island-title">
      <div className={styles.toolbar}>
        <div className={styles.meta}>
          <span className={styles.eyebrow}>{g.eyebrow}</span>
          <h2 id="skill-island-title" className={styles.title}>
            {g.title}
          </h2>
          <p className={styles.summary}>{g.lead}</p>
        </div>
        <div className={styles.badges}>
          <span className={styles.offlinePill}>{g.offlineBadge}</span>
          <span className={styles.controlsTag}>{g.controlsBadge}</span>
          <a
            className={styles.fullscreenLink}
            href={GAME_SRC}
            target="_blank"
            rel="noopener noreferrer"
          >
            {g.openFullscreen} ↗
          </a>
        </div>
      </div>

      <div className={styles.viewport}>
        <iframe
          className={styles.frame}
          src={GAME_SRC}
          title={g.frameTitle}
          allowFullScreen
          loading="lazy"
        />
      </div>
    </section>
  );
}
