import { getFamilyOverview } from '../api/client';
import type { FamilyAttendanceEntry, SubjectCurriculumProgress } from '../api/types';
import { useApi } from '../hooks/useApi';
import { formatLongDate } from '../lib/demo';
import { strings } from '../lib/strings';
import { IconMath, IconScience } from './Icons';
import { StatusBadge } from './StatusBadge';
import styles from './FamilyOverviewPanel.module.css';

const ov = strings.pages.parentMessage.overview;

function AttendanceRow({ entry }: { entry: FamilyAttendanceEntry }) {
  return (
    <li className={styles.attendanceRow} data-subject={entry.subject}>
      <div className={styles.rowDate}>
        <strong>{formatLongDate(entry.date)}</strong>
        <span className={styles.muted}>{ov.periodLabel(entry.period)}</span>
      </div>
      <div className={styles.rowLesson}>
        <span className={styles.subjectChip} data-subject={entry.subject}>
          {entry.subject === 'MATH' ? <IconMath size={14} /> : <IconScience size={14} />}
          <span>{strings.subjects[entry.subject]}</span>
        </span>
        <span className={styles.topicText}>{entry.topic || ov.preparing}</span>
      </div>
      <div className={styles.rowStatus}>
        {entry.state === 'preparing' ? (
          <span className={styles.preparingChip}>{ov.preparing}</span>
        ) : (
          <StatusBadge kind={entry.state} size="sm" />
        )}
      </div>
      <div className={styles.rowCaughtUp}>
        {entry.caught_up_at ? (
          <span className={styles.caughtUpDate}>{formatLongDate(entry.caught_up_at)}</span>
        ) : (
          <span className={styles.muted}>{ov.notCaughtUp}</span>
        )}
      </div>
    </li>
  );
}

function CurriculumCard({ item }: { item: SubjectCurriculumProgress }) {
  const subjectLabel = strings.subjects[item.subject];
  const progressLabel = `${subjectLabel} · ${ov.outcomesProgress(item.completed_outcomes, item.total_outcomes)} · %${item.progress_percent}`;
  return (
    <article className={styles.curriculumCard} data-subject={item.subject}>
      <div className={styles.curriculumHead}>
        <span className={styles.subjectBadge} data-subject={item.subject}>
          {item.subject === 'MATH' ? <IconMath size={18} /> : <IconScience size={18} />}
          <span>{subjectLabel}</span>
        </span>
        <span className={styles.percentPill}>%{item.progress_percent}</span>
      </div>

      <div className={styles.progressBlock}>
        <div className={styles.progressMeta}>
          <span>{ov.outcomesProgress(item.completed_outcomes, item.total_outcomes)}</span>
          <span className={styles.outcomeCode}>{item.current_outcome_id}</span>
        </div>
        <progress
          className={styles.progressBar}
          aria-label={progressLabel}
          value={item.completed_outcomes}
          max={item.total_outcomes}
        />
      </div>

      <div className={styles.topicBlock}>
        <p className={styles.label}>{ov.currentTopicLabel}</p>
        <p className={styles.currentTopic}>{item.current_topic ?? ov.noConfirmedTopic}</p>
        {item.current_outcome_text && (
          <p className={styles.outcomeText}>{item.current_outcome_text}</p>
        )}
      </div>

      {item.latest_note && (
        <div className={styles.noteBox}>
          <p className={styles.label}>
            {ov.latestNoteLabel}
            {item.latest_lesson_date ? ` · ${formatLongDate(item.latest_lesson_date)}` : ''}
          </p>
          <p className={styles.noteText}>{item.latest_note}</p>
        </div>
      )}

      {item.next_outcome_id && item.next_outcome_text && (
        <p className={styles.nextTopic}>
          <strong>{ov.nextTopicLabel}:</strong> {item.next_outcome_id} · {item.next_outcome_text}
        </p>
      )}
    </article>
  );
}

export function FamilyOverviewPanel({ studentId }: { studentId: string }) {
  const { state } = useApi(() => getFamilyOverview(studentId), [studentId]);
  if (state.status !== 'ready') return null;

  const { stats, attendance, curriculum } = state.data;

  return (
    <div className={styles.wrapper}>
      <section className={styles.statsGrid} aria-label={ov.attendanceTitle}>
        <article className={styles.statCard} data-tone="neutral">
          <span className={styles.statLabel}>{ov.absentDays}</span>
          <strong className={styles.statValue}>{ov.absentDaysUnit(stats.absent_days)}</strong>
          <span className={styles.statSub}>{ov.missedLessonsSub(stats.missed_lessons)}</span>
        </article>
        <article className={styles.statCard} data-tone="done">
          <span className={styles.statLabel}>{ov.caughtUpLessons}</span>
          <strong className={styles.statValue}>{stats.caught_up_lessons}</strong>
          <span className={styles.statSub}>{ov.caughtUpDaysSub(stats.caught_up_days)}</span>
        </article>
        <article className={styles.statCard} data-tone="pending">
          <span className={styles.statLabel}>{ov.pendingLessons}</span>
          <strong className={styles.statValue}>{stats.pending_lessons}</strong>
          <span className={styles.statSub}>{ov.missedLessonsSub(stats.missed_lessons)}</span>
        </article>
        <article className={styles.statCard} data-tone="rate">
          <span className={styles.statLabel}>{ov.completionRate}</span>
          <strong className={styles.statValue}>
            {stats.missed_lessons ? `%${stats.completion_percent}` : '—'}
          </strong>
          {stats.missed_lessons > 0 && (
            <progress
              className={styles.statProgress}
              aria-label={ov.completionRate}
              value={stats.completion_percent}
              max={100}
            />
          )}
        </article>
      </section>
      <p className={styles.noReasonNote}>{ov.noReasonNote}</p>

      <section className={styles.panelCard} aria-labelledby="family-attendance-title">
        <h2 id="family-attendance-title" className={styles.sectionTitle}>
          {ov.attendanceTitle}
        </h2>
        {attendance.length === 0 ? (
          <p className={styles.muted}>{ov.attendanceEmpty}</p>
        ) : (
          <>
            <div className={styles.tableHead} aria-hidden="true">
              <span>{ov.missedDayCol}</span>
              <span>{ov.lessonCol}</span>
              <span>{ov.statusCol}</span>
              <span>{ov.caughtUpDayCol}</span>
            </div>
            <ul className={styles.attendanceList}>
              {attendance.map((entry) => (
                <AttendanceRow key={`${entry.date}-${entry.slot_id}`} entry={entry} />
              ))}
            </ul>
          </>
        )}
      </section>

      {curriculum.length > 0 && (
        <section className={styles.panelCard} aria-labelledby="family-curriculum-title">
          <div className={styles.sectionHead}>
            <h2 id="family-curriculum-title" className={styles.sectionTitle}>
              {ov.curriculumTitle}
            </h2>
            <p className={styles.sectionLead}>{ov.curriculumLead}</p>
          </div>
          <div className={styles.curriculumGrid}>
            {curriculum.map((item) => (
              <CurriculumCard key={item.subject} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
