import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AttendancePanel } from '../components/AttendancePanel';
import { getMissed } from '../api/client';
import type { MissedResponse, MissedSlot } from '../api/types';
import { LessonSlotRow } from '../components/LessonSlotRow';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { DEMO_CLASS_ID, DEMO_DATE, formatLongDate } from '../lib/demo';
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
    <>
      <p className={styles.summary}>{t.summary(countStudents(data.slots), data.slots.length)}</p>
      <Todos todos={deriveTodos(data.slots)} />
      <section className={styles.lessons} aria-labelledby="lessons-title">
        <h2 id="lessons-title" className={styles.sectionTitle}>
          {t.lessonsTitle}
        </h2>
        {data.slots.map((slot) => (
          <LessonSlotRow key={slot.slot_id} slot={slot} date={data.date} />
        ))}
      </section>
    </>
  );
}

function Lessons({ initial }: { initial: MissedResponse }) {
  const [data, setData] = useState(initial);
  const flags = useOutletContext<Record<string, boolean>>();
  return (
    <>
      {flags?.manual_attendance && <AttendancePanel data={data} onChange={setData} />}
      <TodayContent data={data} />
    </>
  );
}
export default function TeacherToday() {
  const { state, retry } = useApi(() => getMissed(DEMO_CLASS_ID, DEMO_DATE), [DEMO_DATE]);
  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.date}>{formatLongDate(DEMO_DATE)}</p>
        <h1 className={styles.title}>{t.title}</h1>
        <p className={styles.lead}>{t.lead}</p>
      </header>
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}
      {state.status === 'ready' ? <Lessons initial={state.data} /> : null}
    </div>
  );
}
