import type { ContentLink } from '../api/types';
import { strings } from '../lib/strings';
import styles from './LearnMoreSection.module.css';

export function SimulationCard({ link, online }: { link: ContentLink; online: boolean }) {
  const embed =
    link.embed_url?.startsWith('https://phet.colorado.edu/sims/html/') &&
    link.attribution &&
    link.embed_url;
  return (
    <>
      {online && embed && (
        <iframe
          className={styles.frame}
          title={link.title}
          src={embed}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      )}
      {!online && <p role="status">{strings.resources.offlineSimulation}</p>}
      {link.attribution && <small className={styles.credit}>{link.attribution}</small>}
      {online && (
        <a className={styles.action} href={link.url} target="_blank" rel="noopener noreferrer">
          {strings.resources.openSimulation} ↗
        </a>
      )}
    </>
  );
}
