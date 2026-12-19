import type { ContentLink } from '../api/types';
import { strings } from '../lib/strings';
import { SimulationCard } from './SimulationCard';
import styles from './LearnMoreSection.module.css';

const s = strings.resources;
export function LearnMoreCard({ link, online }: { link: ContentLink; online: boolean }) {
  const sim = link.kind === 'simulation_embed';
  const video =
    link.kind === 'video_embed' &&
    link.embed_url?.startsWith('https://www.youtube-nocookie.com/embed/') &&
    link.embed_url;
  return (
    <article className={styles.card}>
      <header className={styles.head}>
        <strong className={styles.provider}>{link.provider}</strong>
        {link.needs_internet && (
          <span>
            <b aria-hidden="true">◎</b> {s.internet}
          </span>
        )}
        {link.requires_login && (
          <span>
            <b aria-hidden="true">⚿</b> {s.login}
          </span>
        )}
      </header>
      <h3>{link.title}</h3>
      {sim ? (
        <SimulationCard link={link} online={online} />
      ) : (
        <>
          {video &&
            (online ? (
              <iframe
                className={styles.frame}
                title={link.title}
                src={video}
                allowFullScreen
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : (
              <p role="status">{s.offlineVideo}</p>
            ))}
          {link.kind === 'mebi_link' && link.notes && <p>{link.notes}</p>}
          {(online || !link.needs_internet) && (
            <a className={styles.action} href={link.url} target="_blank" rel="noopener noreferrer">
              {s.openResource} ↗
            </a>
          )}
        </>
      )}
    </article>
  );
}
