import { useEffect } from 'react';
import { getContentLinks } from '../api/client';
import { useApi } from '../hooks/useApi';
import { useOnline } from '../hooks/useOnline';
import { strings } from '../lib/strings';
import { LearnMoreCard } from './LearnMoreCard';
import styles from './LearnMoreSection.module.css';

export function LearnMoreSection({
  outcomeId,
  visible = true,
}: {
  outcomeId: string;
  visible?: boolean;
}) {
  const online = useOnline();
  const { state, retry } = useApi(() => getContentLinks(outcomeId), [outcomeId]);
  useEffect(() => {
    if (state.status !== 'error') return;
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [state.status, retry]);
  if (!visible || state.status !== 'ready' || !state.data.length) return null;
  return (
    <section className={styles.section} aria-labelledby="more-title">
      <h2 id="more-title">{strings.pages.studentPackage.moreTitle}</h2>
      {state.data.slice(0, 2).map((link) => (
        <LearnMoreCard key={link.id} link={link} online={online} />
      ))}
    </section>
  );
}
