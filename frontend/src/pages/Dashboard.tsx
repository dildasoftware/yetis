import { useSearchParams, useOutletContext } from 'react-router-dom';
import { useState } from 'react';
import { ParentMessagePreview } from '../components/ParentMessagePreview';
import { getParentMessage, getClass, getDashboard } from '../api/client';
import type {
  DashboardResponse,
  DashboardRow,
  GuidanceAlert,
  ProgressState,
  Student,
} from '../api/types';
import { StateMark } from '../components/StateMark';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { StatusBadge } from '../components/StatusBadge';
import { useApi } from '../hooks/useApi';
import { DEMO_CLASS_ID, DEMO_DATE, formatLongDate } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './Dashboard.module.css';

const d = strings.pages.dashboard;
const NEEDS_STUDY: ProgressState[] = ['stuck', 'not_started'];
const COUNT_ORDER = ['done', 'in_progress', 'stuck', 'not_started'] as const;

/** Satırlardan en çok takılınan soruyu çıkarır; kural, yapay zekâ yok. */
function topStuck(rows: DashboardRow[]) {
  const counts = new Map<string, number>();
  for (const text of rows.flatMap((row) => row.stuck_on_text)) {
    counts.set(text, (counts.get(text) ?? 0) + 1);
  }
  let best: { text: string; count: number } | null = null;
  for (const [text, count] of counts) {
    if (!best || count > best.count) best = { text, count };
  }
  return best;
}

function Counts({ counts, guidance }: { counts: DashboardResponse['counts']; guidance: number }) {
  return (
    <ul className={styles.counts} aria-label={d.countsLabel}>
      {COUNT_ORDER.map((state) => (
        <li key={state} className={styles.count} data-state={state}>
          <StateMark state={state} size={44} />
          <span className={styles.countNumber}>{counts[state]}</span>
          <span className={styles.countLabel}>{strings.status.progress[state]}</span>
        </li>
      ))}
      <li className={styles.count} data-state="guidance">
        <span className={styles.guidanceMark} aria-hidden="true" />
        <span className={styles.countNumber}>{guidance}</span>
        <span className={styles.countLabel}>{strings.status.progress.guidance}</span>
      </li>
    </ul>
  );
}

interface RowProps {
  row: DashboardRow;
  added: boolean;
  onToggle: () => void;
}

function StudentRow({ row, added, onToggle }: RowProps) {
  const c = d.columns;
  return (
    <li className={styles.row} data-state={row.state}>
      <div className={styles.who}>
        <StateMark state={row.state} size={36} />
        <div>
          <p className={styles.name}>{row.display_name}</p>
          <p className={styles.muted}>
            {strings.subjects[row.subject]} · {row.topic}
          </p>
        </div>
      </div>
      <dl className={styles.facts}>
        <div>
          <dt>{c.state}</dt>
          <dd>
            <StatusBadge kind={row.state} size="sm" />
          </dd>
        </div>
        <div>
          <dt>{c.channel}</dt>
          <dd>{row.channel ? d.channels[row.channel] : d.channelNone}</dd>
        </div>
        {row.stuck_on_text.length > 0 ? (
          <div className={styles.wide}>
            <dt>{c.stuckOn}</dt>
            <dd>{row.stuck_on_text.join(' · ')}</dd>
          </div>
        ) : null}
      </dl>
      {NEEDS_STUDY.includes(row.state) ? (
        <button type="button" className={styles.action} aria-pressed={added} onClick={onToggle}>
          {added ? `✓ ${d.addedToStudy}` : d.addToStudy}
        </button>
      ) : null}
    </li>
  );
}

function Rows({ rows }: { rows: DashboardRow[] }) {
  // Etüt listesi bu sürümde yalnız arayüzde tutulur; sunucuya gitmez.
  const [study, setStudy] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setStudy((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  return (
    <ul className={styles.rows}>
      {rows.map((row) => (
        <StudentRow
          key={`${row.student_id}-${row.package_id}`}
          row={row}
          added={study.has(row.student_id)}
          onToggle={() => toggle(row.student_id)}
        />
      ))}
    </ul>
  );
}

function Alert({ alert, name }: { alert: GuidanceAlert; name: string }) {
  const [preview, setPreview] = useState(false);
  return (
    <li className={styles.alert}>
      <StatusBadge kind="guidance" size="sm" />
      <p className={styles.alertText}>{d.guidanceText(name, alert.absent_days)}</p>
      <button
        type="button"
        className={styles.action}
        aria-pressed={preview}
        onClick={() => setPreview(true)}
      >
        {preview ? `✓ ${d.notifiedGuidance}` : d.notifyGuidance}
      </button>
    </li>
  );
}

function Guidance({ alerts, students }: { alerts: GuidanceAlert[]; students: Student[] }) {
  const nameOf = (id: string) =>
    students.find((s) => s.id === id)?.display_name ?? d.unknownStudent;
  return (
    <section className={styles.card} aria-labelledby="guidance-title">
      <h2 id="guidance-title" className={styles.cardTitle}>
        {d.guidanceTitle}
      </h2>
      {alerts.length === 0 ? (
        <p className={styles.muted}>{d.guidanceNone}</p>
      ) : (
        <ul className={styles.alerts}>
          {alerts.map((alert) => (
            <Alert key={alert.student_id} alert={alert} name={nameOf(alert.student_id)} />
          ))}
        </ul>
      )}
      <p className={styles.muted}>{d.guidanceNote}</p>
    </section>
  );
}

function TopStuck({ rows }: { rows: DashboardRow[] }) {
  const top = topStuck(rows);
  return (
    <section className={styles.card} aria-labelledby="top-title">
      <h2 id="top-title" className={styles.cardTitle}>
        {d.topStuckTitle}
      </h2>
      {top ? (
        <>
          <p className={styles.topText}>{top.text}</p>
          <p className={styles.muted}>{d.topStuckCount(top.count)}</p>
        </>
      ) : (
        <p className={styles.muted}>{d.topStuckNone}</p>
      )}
    </section>
  );
}

function Catchup({ data, students }: { data: DashboardResponse; students: Student[] }) {
  const flags = useOutletContext<Record<string, boolean>>();
  if (!flags?.ladder || !data.school_catchup?.length) return null;
  return (
    <section className={styles.card}>
      <h2 className={styles.cardTitle}>{d.schoolCatchup}</h2>
      <ul>
        {data.school_catchup.map((item) => {
          const row = data.rows.find(
            (r) => r.student_id === item.student_id && r.package_id === item.package_id,
          );
          const name =
            students.find((s) => s.id === item.student_id)?.display_name ?? d.unknownStudent;
          return (
            <li key={item.student_id + '/' + item.package_id}>
              <strong>
                {name} · {d.levels[item.level]}
              </strong>
              {row && (
                <div>
                  {strings.subjects[row.subject]} · {row.topic}
                </div>
              )}
              <p>
                {d.reasons[item.reason]} {item.reason === 'stuck' && row?.stuck_on_text.join(' · ')}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function FamilyPreview({ row }: { row: DashboardRow }) {
  const { state } = useApi(
    () => getParentMessage(row.package_id, row.student_id),
    [row.package_id, row.student_id],
  );
  return state.status === 'ready' ? (
    <section className={styles.family}>
      <h2>{strings.design.parent}</h2>
      <ParentMessagePreview message={state.data} />
    </section>
  ) : null;
}
function Board({ data, students }: { data: DashboardResponse; students: Student[] }) {
  return (
    <>
      <Counts counts={data.counts} guidance={data.guidance_alerts.length} />
      <Catchup data={data} students={students} />
      <div className={styles.layout}>
        <section className={styles.card} aria-labelledby="rows-title">
          <h2 id="rows-title" className={styles.cardTitle}>
            {d.rowsTitle}
          </h2>
          {data.rows.length === 0 ? <EmptyState title={d.empty} /> : <Rows rows={data.rows} />}
        </section>
        <div className={styles.side}>
          {data.rows[0] && <FamilyPreview row={data.rows[0]} />}
          <Guidance alerts={data.guidance_alerts} students={students} />
          <TopStuck rows={data.rows} />
        </div>
      </div>
    </>
  );
}

async function loadBoard(date: string) {
  const [data, school] = await Promise.all([
    getDashboard(DEMO_CLASS_ID, date),
    getClass(DEMO_CLASS_ID),
  ]);
  return { data, students: school.students };
}

export default function Dashboard() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('date') ?? '';
  const parsed = new Date(raw + 'T12:00:00Z');
  const date =
    /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
    !Number.isNaN(parsed.valueOf()) &&
    parsed.toISOString().startsWith(raw + 'T')
      ? raw
      : DEMO_DATE;
  const { state, retry } = useApi(() => loadBoard(date), [date]);
  return (
    <div className={styles.page}>
      <label>
        {strings.journey.lessonDate}{' '}
        <input
          type="date"
          value={date}
          onChange={(e) => {
            if (e.target.value) setParams({ date: e.target.value });
          }}
        />
      </label>
      <header className={styles.hero}>
        <p className={styles.date}>{d.date(formatLongDate(date))}</p>
        <h1 className={styles.title}>{d.title}</h1>
        <p className={styles.lead}>{d.lead}</p>
      </header>
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}
      {state.status === 'ready' ? (
        <Board data={state.data.data} students={state.data.students} />
      ) : null}
    </div>
  );
}
