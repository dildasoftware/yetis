import { useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import { getClass, getDashboard, getParentMessage } from '../api/client';
import type {
  DashboardResponse,
  DashboardRow,
  GuidanceAlert,
  ProgressState,
  Student,
} from '../api/types';
import { ParentMessagePreview } from '../components/ParentMessagePreview';
import { ReturnPlan } from '../components/ReturnPlan';
import { StateMark } from '../components/StateMark';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { StatusBadge } from '../components/StatusBadge';
import { TeacherFamilyMessages } from '../components/TeacherFamilyMessages';
import { useApi } from '../hooks/useApi';
import { DEMO_CLASS_ID, formatLongDate, lessonDateFromQuery } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './Dashboard.module.css';

const d = strings.pages.dashboard;
const NEEDS_STUDY: ProgressState[] = ['stuck', 'not_started'];
const COUNT_ORDER = ['done', 'stuck', 'not_started'] as const;

function Counts({ counts, guidance }: { counts: DashboardResponse['counts']; guidance: number }) {
  return (
    <ul className={styles.counts} aria-label={d.countsLabel}>
      {COUNT_ORDER.map((state) => (
        <li key={state} className={styles.count} data-state={state}>
          <StateMark
            state={state}
            size={36}
            surface={state === 'not_started' ? 'light' : 'vivid'}
          />
          <span className={styles.countNumber}>{counts[state]}</span>
          <span className={styles.countLabel}>{strings.status.progress[state]}</span>
        </li>
      ))}
      <li className={styles.count} data-state="guidance">
        <StateMark state="guidance" size={36} surface="vivid" />
        <span className={styles.countNumber}>{guidance}</span>
        <span className={styles.countLabel}>{strings.status.progress.guidance}</span>
      </li>
      <li className={`${styles.count} ${styles.countInline}`} data-state="in_progress">
        <StateMark state="in_progress" size={24} surface="light" />
        <span className={styles.countInlineNum}>{counts.in_progress}</span>
        <span className={styles.countInlineLabel}>{strings.status.progress.in_progress}</span>
      </li>
    </ul>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2);
}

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

function MiniProgress({ states }: { states: DashboardRow['question_states'] }) {
  const boxes = Object.entries(states ?? {});
  return (
    <span className={styles.miniBoxes}>
      {boxes.map(([id, kind], i) => (
        <span
          key={id}
          className={styles.miniBox}
          data-kind={kind}
          role="img"
          aria-label={`${strings.pages.studentPackage.questionOf(i + 1, boxes.length)} · ${strings.status.progress[kind]}`}
        >
          {kind === 'stuck' ? '!' : kind === 'done' ? '✓' : ''}
        </span>
      ))}
    </span>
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
      <div className={styles.rowTop}>
        <div className={styles.who}>
          <span className={styles.avatar} aria-hidden="true">
            {initials(row.display_name)}
          </span>
          <div>
            <p className={styles.name}>{row.display_name}</p>
            <p className={styles.muted}>
              {row.channel ? d.channels[row.channel] : d.channelNone} ·{' '}
              {strings.subjects[row.subject]} · {row.topic}
            </p>
          </div>
        </div>
        <div className={styles.rowRight}>
          <MiniProgress states={row.question_states} />
          <span className="visually-hidden">
            {c.state}: {strings.status.progress[row.state]}
          </span>
          <StatusBadge kind={row.state} size="sm" />
          {row.state === 'not_started' ? (
            <Link className={styles.paperBtn} to={`/print/${encodeURIComponent(row.package_id)}`}>
              {d.paperCta}
            </Link>
          ) : null}
        </div>
      </div>

      {row.stuck_on_text.length > 0 ? (
        <div className={styles.stuckBar}>
          <p className={styles.stuckText}>
            <strong>{c.stuckOn}:</strong> {row.stuck_on_text.join(' · ')}
          </p>
          <button
            type="button"
            className={styles.navyAction}
            aria-pressed={added}
            onClick={onToggle}
          >
            {added ? `✓ ${d.addedToStudy}` : d.addToStudy}
          </button>
        </div>
      ) : NEEDS_STUDY.includes(row.state) ? (
        <div className={styles.rowActions}>
          <button
            type="button"
            className={styles.studyAction}
            aria-pressed={added}
            onClick={onToggle}
          >
            {added ? `✓ ${d.addedToStudy}` : d.addToStudy}
          </button>
        </div>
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
      <div className={styles.alertWho}>
        <span className={styles.avatarGuidance} aria-hidden="true">
          {initials(name)}
        </span>
        <div>
          <p className={styles.alertName}>{name}</p>
          <p className={styles.alertText}>{d.guidanceText(name, alert.absent_days)}</p>
        </div>
      </div>
      <p className={styles.alertNote}>{d.guidanceInlineNote}</p>
      <button
        type="button"
        className={styles.guidanceBtn}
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
    <section className={styles.guidanceSection} aria-labelledby="guidance-title">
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
    <section id="catchup" className={styles.card}>
      <h2 className={styles.cardTitle}>{d.schoolCatchup}</h2>
      <ul className={styles.catchupList}>
        {data.school_catchup.map((item) => {
          const row = data.rows.find(
            (r) => r.student_id === item.student_id && r.package_id === item.package_id,
          );
          const name =
            students.find((s) => s.id === item.student_id)?.display_name ?? d.unknownStudent;
          return (
            <li key={item.student_id + '/' + item.package_id} className={styles.catchupItem}>
              <strong>
                {name} · {d.levels[item.level]}
              </strong>
              {row && (
                <div className={styles.muted}>
                  {strings.subjects[row.subject]} · {row.topic}
                </div>
              )}
              <p className={styles.catchupReason}>
                {d.reasons[item.reason]} {item.reason === 'stuck' && row?.stuck_on_text.join(' · ')}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function LadderCard() {
  return (
    <section className={styles.ladderCard} aria-labelledby="ladder-title">
      <h2 id="ladder-title" className={styles.ladderTitle}>
        {d.ladderTitle}
      </h2>
      <ol className={styles.ladderList}>
        {d.ladderSteps.map((step) => (
          <li key={step.level} className={styles.ladderStep} data-level={step.level}>
            <strong>{step.title}</strong> · {step.detail}
          </li>
        ))}
      </ol>
    </section>
  );
}

function FamilyPreview({ row }: { row: DashboardRow }) {
  const { state } = useApi(
    () => getParentMessage(row.package_id, row.student_id),
    [row.package_id, row.student_id],
  );
  return state.status === 'ready' ? (
    <section className={styles.familyCard}>
      <h2 className={styles.familyTitle}>{strings.design.parent}</h2>
      <ParentMessagePreview message={state.data} />
      <p className={styles.familyNote}>{d.parentFooterNote}</p>
    </section>
  ) : null;
}

function Board({ data, students }: { data: DashboardResponse; students: Student[] }) {
  const flags = useOutletContext<Record<string, boolean>>();
  const [planStudent, selectStudent] = useState('');
  return (
    <>
      <Counts counts={data.counts} guidance={data.guidance_alerts.length} />
      <div className={styles.layout}>
        <div className={styles.mainCol}>
          <section aria-labelledby="rows-title" className={styles.rowsSection}>
            <h2 id="rows-title" className={styles.sectionTitle}>
              {d.rowsTitle}
            </h2>
            {data.rows.length === 0 ? <EmptyState title={d.empty} /> : <Rows rows={data.rows} />}
          </section>
          <Guidance alerts={data.guidance_alerts} students={students} />
          <Catchup data={data} students={students} />
          {flags?.return_plan && (
            <>
              <label>
                {strings.returnPlan.teacherTitle}{' '}
                <select
                  aria-label={strings.returnPlan.selectStudent}
                  value={planStudent}
                  onChange={(e) => selectStudent(e.target.value)}
                >
                  <option value="">{strings.returnPlan.selectStudent}</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.display_name}
                    </option>
                  ))}
                </select>
              </label>
              {planStudent && <ReturnPlan student={planStudent} teacher endDate={data.date} />}
            </>
          )}
        </div>
        <aside className={styles.side}>
          {data.rows[0] && <FamilyPreview row={data.rows[0]} />}
          <TeacherFamilyMessages students={students} />
          <LadderCard />
          <TopStuck rows={data.rows} />
        </aside>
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
  const date = lessonDateFromQuery(params);
  const { state, retry } = useApi(() => loadBoard(date), [date]);
  return (
    <div className={styles.page}>
      <div className={styles.topRow}>
        <Link to="/teacher" className={styles.back}>
          ← {strings.pages.packageReview.backToToday}
        </Link>
        <label className={styles.datePicker}>
          <span>{strings.journey.lessonDate}</span>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) setParams({ date: e.target.value });
            }}
          />
        </label>
      </div>
      <header className={styles.hero}>
        <h1 className={styles.title}>{d.title}</h1>
        <p className={styles.subtitle}>
          <span>{d.date(formatLongDate(date))}</span>
          <span>
            {' '}
            · {strings.app.schoolLine} · {d.lead}
          </span>
        </p>
      </header>
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}
      {state.status === 'ready' ? (
        <Board data={state.data.data} students={state.data.students} />
      ) : null}
    </div>
  );
}
