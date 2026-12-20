import { getEvalSummary } from '../api/client';
import type { EvalSummary } from '../api/types';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
import styles from './Eval.module.css';

const e = strings.pages.eval;
const checks = strings.pages.packageReview.checkTags;
const percent = new Intl.NumberFormat('tr-TR', { style: 'percent', maximumFractionDigits: 0 });
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}
function ratio(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= 1;
}
function Metric({
  label,
  data,
  field,
}: {
  label: string;
  data: unknown;
  field: 'accuracy' | 'rate';
}) {
  const { n, ci95, [field]: value } = record(data);
  const count = typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 ? n : null;
  const rate = count && ratio(value) ? percent.format(value) : e.noValue;
  const bounds =
    !!count &&
    Array.isArray(ci95) &&
    ci95.length === 2 &&
    ratio(ci95[0]) &&
    ratio(ci95[1]) &&
    ci95[0] <= ci95[1]
      ? ci95
      : null;
  return (
    <div className={styles.kpi}>
      <dt>{label}</dt>
      <dd>{rate}</dd>
      <dd className={styles.details}>
        {e.confidenceInterval}{' '}
        {bounds ? bounds.map((p) => percent.format(p)).join(' – ') : e.noValue}
        {bounds && (
          <span className={styles.track} aria-hidden="true">
            <span
              style={{ left: percentStyle(bounds[0]), width: percentStyle(bounds[1] - bounds[0]) }}
            />
          </span>
        )}
      </dd>
      <dd className={styles.details}>
        {e.sampleSize} {count ?? e.noValue}
      </dd>
    </div>
  );
}
function percentStyle(value: number) {
  return String(value * 100) + '%';
}
function Gate({ data, title }: { data: unknown; title: string }) {
  const gate = record(data),
    rates = record(gate.per_type);
  return (
    <section className={styles.card} aria-label={title}>
      <h2 className={styles.cardTitle}>{title}</h2>
      <p>{e.detectionRate}</p>
      <dl className={styles.grid}>
        {Object.entries(checks).map(([key, label]) => (
          <Metric key={key} label={label} field="rate" data={rates[key]} />
        ))}
        <Metric label={e.falseAlarmRate} field="rate" data={gate.false_alarm} />
      </dl>
    </section>
  );
}
function Results({ summary }: { summary: EvalSummary }) {
  const report = record(summary);
  const matching = record(report.set1),
    gate = record(report.set2);
  const date = typeof report.generated_at === 'string' ? new Date(report.generated_at) : null;
  const mode =
    typeof report.mode === 'string' && Object.hasOwn(e.modes, report.mode)
      ? e.modes[report.mode as keyof typeof e.modes]
      : e.noValue;
  const unmeasured = Array.isArray(report.not_measured)
    ? report.not_measured.filter((x): x is string => typeof x === 'string')
    : [];
  const rulesOnly = report.mode === 'RULES';
  return (
    <div className={styles.stack}>
      {summary.available === false && <p role="status">{e.noReport}</p>}
      <div className={styles.card}>
        <dl className={styles.grid}>
          <div>
            <dt>{e.date}</dt>
            <dd>
              {date && Number.isFinite(date.getTime()) ? (
                <time dateTime={date.toISOString()}>{date.toLocaleString('tr-TR')}</time>
              ) : (
                e.noValue
              )}
            </dd>
          </div>
          <div>
            <dt>{e.mode}</dt>
            <dd>{mode}</dd>
          </div>
          <div>
            <dt>{e.split}</dt>
            <dd>{report.split === 'test' || report.split === 'dev' ? report.split : e.noValue}</dd>
          </div>
        </dl>
      </div>
      <section className={styles.card} aria-label={e.matchingTitle}>
        <h2 className={styles.cardTitle}>{e.matchingTitle}</h2>
        {matching.available === false && typeof matching.reason === 'string' ? (
          <p>{matching.reason}</p>
        ) : (
          <p>{e.accuracy}</p>
        )}
        <dl className={styles.grid}>
          <Metric label={e.ai} data={matching} field="accuracy" />
          <Metric label={e.baseline} data={matching.baseline} field="accuracy" />
        </dl>
      </section>
      <Gate title={rulesOnly ? e.rulesGate : e.qualityTitle} data={gate} />
      {!rulesOnly && gate.rules_only != null && <Gate title={e.rulesGate} data={gate.rules_only} />}
      <section className={styles.card}>
        <h2 className={styles.cardTitle}>{e.notMeasured}</h2>
        <p>{unmeasured.length ? unmeasured.join(', ') : e.learning}</p>
      </section>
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
      {state.status === 'loading' && <LoadingState label={e.loading} />}
      {state.status === 'error' && <ErrorState error={state.error} onRetry={retry} />}
      {state.status === 'ready' && <Results summary={state.data} />}
    </div>
  );
}
