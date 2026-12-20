import { LivePinField } from '../components/LivePinField';
import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AttendancePanel } from '../components/AttendancePanel';
import { WeekSchedule } from '../components/WeekSchedule';
import { getDashboard, getMissed } from '../api/client';
import type { DashboardRow, MissedResponse, MissedSlot } from '../api/types';
import { LessonSlotRow } from '../components/LessonSlotRow';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { DEMO_CLASS_ID, DEMO_DATE } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './TeacherToday.module.css';

const t = strings.pages.teacherToday;
const MAX_TODOS = 3;

interface Todo {
  key: string;
  title: string;
  hint: string;
  href: string;
  tone: 'note' | 'review' | 'guidance';
}

/** Ekrandaki verilerden öğretmenin sıradaki işlerini çıkarır: not, inceleme, rehberlik. */
function deriveTodos({ slots, date }: MissedResponse): Todo[] {
  const todos: Todo[] = [];
  for (const slot of slots) {
    const anchor = `#slot-${slot.slot_id}`;
    if (!slot.package) {
      todos.push({
        key: `note-${slot.slot_id}`,
        title: t.todoNote(slot.period),
        hint: t.todoNoteHint,
        href: anchor,
        tone: 'note',
      });
    } else if (slot.package.status === 'review' || slot.package.status === 'draft') {
      const href = `/teacher/package/${encodeURIComponent(slot.package.id)}`;
      todos.push({
        key: `review-${slot.slot_id}`,
        title: t.todoReview(slot.period),
        hint: t.todoReviewHint,
        href,
        tone: 'review',
      });
    }
  }
  const seen = new Set<string>();
  for (const student of slots.flatMap((slot) => slot.absent_students)) {
    if (!student.over_threshold || seen.has(student.id)) continue;
    seen.add(student.id);
    todos.push({
      key: `guidance-${student.id}`,
      title: t.todoGuidance(student.display_name),
      hint: t.todoGuidanceHint(student.absent_streak),
      href: '/teacher/dashboard?date=' + encodeURIComponent(date),
      tone: 'guidance',
    });
  }
  return todos.slice(0, MAX_TODOS);
}

function countStudents(slots: MissedSlot[]) {
  return new Set(slots.flatMap((slot) => slot.absent_students.map((student) => student.id))).size;
}

function Todos({ todos }: { todos: Todo[] }) {
  return (
    <section className={styles.todos} aria-labelledby="todo-title">
      <h2 id="todo-title" className={styles.sectionTitle}>
        {t.todoTitle}
      </h2>
      {todos.length === 0 ? (
        <p className={styles.todoNone}>{t.todoNone}</p>
      ) : (
        <ol className={styles.todoList}>
          {todos.map((todo, index) => (
            <li key={todo.key}>
              <a className={styles.todo} href={todo.href} data-tone={todo.tone}>
                <span className={styles.todoNumber} aria-hidden="true">
                  {index + 1}
                </span>
                <span className={styles.todoText}>
                  <strong>{todo.title}</strong>
                  <span>{todo.hint}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function TodayContent({ data }: { data: MissedResponse }) {
  if (data.slots.length === 0) {
    return <EmptyState title={t.empty}>{t.emptyHint}</EmptyState>;
  }
  return (
    <div className={styles.lessonLayout}>
      <section className={styles.lessons} aria-labelledby="lessons-title">
        <h2 id="lessons-title" className={styles.sectionTitle}>
          {t.lessonsTitle}
        </h2>
        {data.slots.map((slot) => (
          <LessonSlotRow key={slot.slot_id} slot={slot} date={data.date} />
        ))}
      </section>
      <Todos todos={deriveTodos(data)} />
      <WeekSchedule date={data.date} />
    </div>
  );
}

function caughtUpRatio(rows: DashboardRow[]) {
  const assigned = new Set(rows.map((row) => row.student_id));
  const unfinished = new Set(
    rows.filter((row) => row.state !== 'done').map((row) => row.student_id),
  );
  return `${assigned.size - unfinished.size}/${assigned.size}`;
}

function TodayHeader({ data, children }: { data: MissedResponse; children: React.ReactNode }) {
  return (
    <header className={styles.hero}>
      <div>
        <h1 className={styles.title}>
          {data.slots.length ? (
            <>
              <span className="visually-hidden">{t.title}</span>
              <span>
                {strings.design.greeting} {t.summary(countStudents(data.slots), data.slots.length)}
              </span>
            </>
          ) : (
            t.title
          )}
        </h1>
        <p className={styles.lead}>{t.lead}</p>
      </div>
      {children}
    </header>
  );
}

function Lessons({
  initial,
  attendanceOpen,
}: {
  initial: MissedResponse;
  attendanceOpen: boolean;
}) {
  const [data, setData] = useState(initial);
  const flags = useOutletContext<Record<string, boolean>>();
  const board = useApi(() => getDashboard(data.class_id, data.date), [data.class_id, data.date]);
  const reviewing = data.slots.filter((slot) => slot.package?.status === 'review').length;
  return (
    <>
      <TodayHeader data={data}>
        <dl className={styles.metrics}>
          <div>
            <dt>{t.caughtUp}</dt>
            <dd>
              {board.state.status === 'ready' ? (
                caughtUpRatio(board.state.data.rows)
              ) : (
                <>
                  <span aria-hidden="true">—</span>
                  <span className="visually-hidden">
                    {board.state.status === 'error'
                      ? t.progressUnavailable
                      : strings.states.loading}
                  </span>
                </>
              )}
              {board.state.status === 'error' && (
                <button type="button" onClick={board.retry}>
                  {strings.states.retry}
                </button>
              )}
            </dd>
          </div>
          <div>
            <dt>{t.underReview}</dt>
            <dd>{reviewing}</dd>
          </div>
        </dl>
      </TodayHeader>
      {flags?.manual_attendance && (
        <div id="attendance-panel" hidden={!attendanceOpen}>
          <AttendancePanel
            data={data}
            onChange={(updated) => {
              setData(updated);
              board.retry();
            }}
          />
        </div>
      )}
      <TodayContent data={data} />
    </>
  );
}
export default function TeacherToday() {
  const [date, setDate] = useState(DEMO_DATE);
  const [attendanceOpen, setAttendanceOpen] = useState(false);
  const flags = useOutletContext<Record<string, boolean>>();
  const { state, retry } = useApi(() => getMissed(DEMO_CLASS_ID, date), [date]);
  return (
    <div className={styles.page}>
      <div className={styles.toolbar}>
        <label>
          {strings.journey.lessonDate}{' '}
          <input
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) setDate(e.target.value);
            }}
          />
        </label>
        {flags?.manual_attendance && state.status === 'ready' && (
          <button
            className={styles.attendanceToggle}
            type="button"
            aria-controls="attendance-panel"
            aria-expanded={attendanceOpen}
            onClick={() => setAttendanceOpen(!attendanceOpen)}
          >
            {t.markAttendance}
          </button>
        )}
      </div>
      {state.status !== 'ready' && <h1>{t.title}</h1>}
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}
      {state.status === 'ready' ? (
        <Lessons initial={state.data} attendanceOpen={attendanceOpen} />
      ) : null}
      <LivePinField />
    </div>
  );
}
