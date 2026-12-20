import { getEvalSummary } from '../api/client';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
import styles from './Eval.module.css';

const e = strings.pages.eval;

function formatValue(val: unknown): string {
  if (typeof val === 'number') {
    return val > 0 && val <= 1 ? `%${Math.round(val * 100)}` : String(val);
  }
  if (Array.isArray(val) && val.length === 2 && val.every((x) => typeof x === 'number')) {
    return `${formatValue(val[0])} – ${formatValue(val[1])}`;
  }
  if (typeof val === 'string') return val;
  if (typeof val === 'boolean') return val ? '✓' : '–';
  return e.noValue;
}

function MetricEntries({ data }: { data: Record<string, unknown> }) {
  const entries = Object.entries(data).filter(
    ([key, val]) =>
      key !== 'available' &&
      (typeof val === 'number' ||
        typeof val === 'string' ||
        typeof val === 'boolean' ||
        (Array.isArray(val) && val.length === 2)),
  );
  if (entries.length === 0) return null;
  return (
    <dl className={styles.grid}>
      {entries.map(([key, val]) => (
        <div key={key} className={styles.kpi}>
          <dt>{key.replace(/_/g, ' ')}</dt>
          <dd>{formatValue(val)}</dd>
        </div>
      ))}
    </dl>
  );
}

function EvalResults({ data }: { data: Record<string, unknown> }) {
  const matching =
    data.matching && typeof data.matching === 'object'
      ? (data.matching as Record<string, unknown>)
      : null;
  const quality =
    data.quality && typeof data.quality === 'object'
      ? (data.quality as Record<string, unknown>)
      : null;

  return (
    <div className={styles.stack}>
      {matching ? (
        <section className={styles.card} aria-labelledby="matching-title">
          <h2 id="matching-title" className={styles.cardTitle}>
            {e.matchingTitle}
          </h2>
          <MetricEntries data={matching} />
        </section>
      ) : null}
      {quality ? (
        <section className={styles.card} aria-labelledby="quality-title">
          <h2 id="quality-title" className={styles.cardTitle}>
            {e.qualityTitle}
          </h2>
          <MetricEntries data={quality} />
        </section>
      ) : null}
      {!matching && !quality ? (
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>{e.rawTitle}</h2>
          <MetricEntries data={data} />
          <pre className={styles.raw}>{JSON.stringify(data, null, 2)}</pre>
        </section>
      ) : null}
    </div>
  );
}

export default function Eval() {
  const { state, retry } = useApi(getEvalSummary, []);
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <h1 className={styles.title}>{e.title}</h1>
        <p className={styles.lead}>{e.lead}</p>
      </header>
      {state.status === 'loading' ? <LoadingState label={e.loading} /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}
      {state.status === 'ready' && state.data.available === false ? (
        <EmptyState title={e.empty}>{e.emptyHint}</EmptyState>
      ) : null}
      {state.status === 'ready' && state.data.available !== false ? (
        <EvalResults data={state.data} />
      ) : null}
    </div>
  );
}
