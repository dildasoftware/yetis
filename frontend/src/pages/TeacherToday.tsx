import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { getClass, getMissed } from '../api/client';
import type { LessonSlot, MissedResponse, MissedSlot } from '../api/types';
import { AttendancePanel } from '../components/AttendancePanel';
import { LessonSlotRow } from '../components/LessonSlotRow';
import { LivePinField } from '../components/LivePinField';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { WeekSchedule } from '../components/WeekSchedule';
import { useApi } from '../hooks/useApi';
import { DEMO_CLASS_ID, DEMO_DATE } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './TeacherToday.module.css';

const t = strings.pages.teacherToday;
const MAX_TODOS = 3;
const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

interface Todo {
  key: string;
  title: string;
  hint: string;
  href: string;
  tone: 'note' | 'review' | 'guidance';
}

/** Ekrandaki verilerden öğretmenin sıradaki işlerini çıkarır: not, inceleme, rehberlik. */
function deriveTodos(slots: MissedSlot[]): Todo[] {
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
      href: '/teacher/dashboard',
      tone: 'guidance',
    });
  }
  return todos.slice(0, MAX_TODOS);
}

function countStudents(slots: MissedSlot[]) {
  return new Set(slots.flatMap((slot) => slot.absent_students.map((student) => student.id))).size;
}

function PresentSlotRow({ slot }: { slot: LessonSlot }) {
  const timeRange = t.periodTimes[slot.period];
  return (
    <article className={styles.presentRow} data-subject={slot.subject}>
      <span className={styles.presentPeriod} aria-hidden="true">
        {slot.period}
      </span>
      <div className={styles.presentCopy}>
        <h3 className={styles.presentSubject}>{strings.subjects[slot.subject]}</h3>
        {timeRange ? <p className={styles.presentMeta}>{timeRange}</p> : null}
      </div>
      <span className={styles.presentPill}>{t.everyonePresent}</span>
    </article>
  );
}

function Todos({ todos }: { todos: Todo[] }) {
  return (
    <section className={styles.todos} aria-labelledby="todo-title">
      <h2 id="todo-title" className={styles.sectionTitle}>
        {todos.length > 0 ? (
          <>
            <span className="visually-hidden">{t.todoTitle}</span>
            <span>{t.todoCountTitle(todos.length)}</span>
          </>
        ) : (
          t.todoTitle
        )}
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

function TodayContent({ data, timetable }: { data: MissedResponse; timetable: LessonSlot[] }) {
  if (data.slots.length === 0) {
    return <EmptyState title={t.empty}>{t.emptyHint}</EmptyState>;
  }
  const day = WEEKDAYS[new Date(`${data.date}T12:00:00Z`).getUTCDay()];
  const daySlots = timetable
    .filter((s) => s.day === day)
    .sort((a, b) => a.period - b.period);
  const missedMap = new Map(data.slots.map((s) => [s.slot_id, s]));
  const combined = daySlots.length
    ? daySlots.map((slot) => ({ slot, missed: missedMap.get(slot.slot_id) }))
    : data.slots.map((m) => ({ slot: null, missed: m }));

  return (
    <>
      <Todos todos={deriveTodos(data.slots)} />
      <div className={styles.lessonLayout}>
        <section className={styles.lessons} aria-labelledby="lessons-title">
          <h2 id="lessons-title" className={styles.sectionTitle}>
            <span className="visually-hidden">{t.lessonsTitle}</span>
            <span>{t.allLessonsTitle}</span>
          </h2>
          {combined.map(({ slot, missed }) =>
            missed ? (
              <LessonSlotRow key={missed.slot_id} slot={missed} date={data.date} />
            ) : slot ? (
              <PresentSlotRow key={slot.slot_id} slot={slot} />
            ) : null,
          )}
        </section>
        <WeekSchedule date={data.date} />
      </div>
    </>
  );
}

function TodayHeader({ data }: { data?: MissedResponse }) {
  const reviewCount =
    data?.slots.filter((s) => s.package?.status === 'review' || s.package?.status === 'draft')
      .length ?? 0;
  const approvedCount = data?.slots.filter((s) => s.package?.status === 'approved').length ?? 0;
  const totalSlots = data?.slots.length ?? 0;
  return (
    <header className={styles.hero}>
      <div className={styles.heroMain}>
        <h1 className={styles.title}>
          {data && data.slots.length ? (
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
      {data && totalSlots > 0 ? (
        <div className={styles.heroStats}>
          <div className={styles.statCard} data-tone="light">
            <strong>
              {approvedCount}/{totalSlots}
            </strong>
            <span>{t.heroStatDone}</span>
          </div>
          <div className={styles.statCard} data-tone="sun">
            <strong>{reviewCount}</strong>
            <span>{t.heroStatReview}</span>
          </div>
        </div>
      ) : null}
    </header>
  );
}

function Lessons({ initial }: { initial: MissedResponse }) {
  const [data, setData] = useState(initial);
  const flags = useOutletContext<Record<string, boolean>>();
  const classState = useApi(() => getClass(DEMO_CLASS_ID), []);
  const timetable = classState.state.status === 'ready' ? classState.state.data.timetable : [];
  return (
    <>
      <TodayHeader data={data} />
      {flags?.manual_attendance && <AttendancePanel data={data} onChange={setData} />}
      <TodayContent data={data} timetable={timetable} />
    </>
  );
}

export default function TeacherToday() {
  const [date, setDate] = useState(DEMO_DATE);
  const { state, retry } = useApi(() => getMissed(DEMO_CLASS_ID, date), [date]);
  return (
    <div className={styles.page}>
      <div className={styles.utilityBar}>
        <LivePinField />
        <label className={styles.datePicker}>
          <span>{strings.journey.lessonDate}</span>
          <input
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) setDate(e.target.value);
            }}
          />
        </label>
      </div>
      {state.status !== 'ready' && <TodayHeader />}
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}
      {state.status === 'ready' ? <Lessons initial={state.data} /> : null}
    </div>
  );
}
