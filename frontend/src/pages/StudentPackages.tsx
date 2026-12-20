import { useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { getClass, getMissed, getStudentPackages } from '../api/client';
import type { MissedSlot, ProgressState, StudentPackageCard } from '../api/types';
import { IconLab, IconMath, IconScience, IconVideo } from '../components/Icons';
import { Mascot } from '../components/Mascot';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { StatusBadge } from '../components/StatusBadge';
import { useApi } from '../hooks/useApi';
import { linksForOutcome } from '../lib/curriculum';
import { DEMO_CLASS_ID, DEMO_DATE } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './StudentPackages.module.css';

const s = strings.pages.studentPackages;
const EST_MINUTES = 7;
const BOX_GOAL = 5;

const DAY = new Intl.DateTimeFormat('tr-TR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

type FilterKey = 'all' | 'pending' | 'done';

function dayLabel(isoDate: string) {
  return DAY.format(new Date(`${isoDate}T12:00:00Z`));
}

function actionLabel(state: ProgressState) {
  if (state === 'not_started') return s.start;
  return state === 'done' ? s.review : s.resume;
}

function firstName(displayName: string | undefined): string | null {
  if (!displayName) return null;
  const part = displayName.trim().split(/\s+/)[0];
  return part || null;
}

async function loadStudentHub(studentId: string) {
  const [cards, school, missed] = await Promise.all([
    getStudentPackages(studentId),
    getClass(DEMO_CLASS_ID).catch(() => null),
    getMissed(DEMO_CLASS_ID, DEMO_DATE).catch(() => null),
  ]);
  const student = school?.students.find((st) => st.id === studentId);
  const preparingSlots: MissedSlot[] = (missed?.slots ?? []).filter(
    (slot) =>
      slot.absent_students.some((st) => st.id === studentId) &&
      (!slot.package || slot.package.status !== 'approved') &&
      !cards.some((c) => c.slot_id === slot.slot_id && c.date === (missed?.date ?? '')),
  );
  return {
    cards,
    studentName: firstName(student?.display_name),
    preparingSlots,
    missedDate: missed?.date ?? DEMO_DATE,
  };
}

function PackageCard({
  studentId,
  card,
  offline,
}: {
  studentId: string;
  card: StudentPackageCard;
  offline?: boolean;
}) {
  const href = `/student/${encodeURIComponent(studentId)}/package/${encodeURIComponent(card.package_id)}`;
  const outcomeId = card.outcome_id;
  const hasLab = outcomeId
    ? linksForOutcome(outcomeId).some((link) => link.kind === 'simulation_embed')
    : false;
  const lessonsBase = `/student/${encodeURIComponent(studentId)}/lessons`;
  return (
    <li className={styles.card} data-subject={card.subject}>
      <div className={styles.cardBand}>
        <span className={styles.subjectIcon} aria-hidden="true">
          {card.subject === 'MATH' ? <IconMath size={22} /> : <IconScience size={22} />}
        </span>
        <div className={styles.bandCopy}>
          <p className={styles.meta}>
            {strings.subjects[card.subject]} · {dayLabel(card.date)}
          </p>
          <h2 className={styles.topic}>{card.topic}</h2>
        </div>
      </div>

      <div className={styles.cardBody}>
        <div className={styles.badges}>
          <span className={styles.chipTime}>{s.durationChip(EST_MINUTES)}</span>
          <span className={styles.chipApproved}>{s.approved}</span>
          {offline ? <span className={styles.chipOffline}>{s.offlineChip}</span> : null}
          <StatusBadge kind={card.state} size="sm" />
        </div>
        {outcomeId ? (
          <div className={styles.moduleLinks} role="group" aria-label={s.modulesLabel}>
            <Link
              className={styles.moduleLink}
              data-kind="video"
              to={`${lessonsBase}?outcome=${encodeURIComponent(outcomeId)}&tab=video`}
            >
              <IconVideo size={14} />
              <span>{s.openVideo}</span>
            </Link>
            <Link
              className={styles.moduleLink}
              data-kind={hasLab ? 'lab' : 'labMuted'}
              to={`${lessonsBase}?outcome=${encodeURIComponent(outcomeId)}&tab=lab`}
            >
              <IconLab size={14} />
              <span>{s.openLab}</span>
            </Link>
          </div>
        ) : null}
        {card.solved_question_ids && (
          <label className={styles.progressLabel}>
            <span>{strings.journey.questions(card.solved_question_ids.length)}</span>
            <progress max={3} value={card.solved_question_ids.length} />
          </label>
        )}
        <Link className={styles.cta} to={href}>
          {actionLabel(card.state)}
        </Link>
      </div>
    </li>
  );
}

function PreparingCard({ slot, date }: { slot: MissedSlot; date: string }) {
  return (
    <li className={styles.preparingCard} data-subject={slot.subject}>
      <span className={styles.preparingIcon} aria-hidden="true">
        {slot.subject === 'MATH' ? <IconMath size={22} /> : <IconScience size={22} />}
      </span>
      <div className={styles.preparingCopy}>
        <p className={styles.meta}>
          {strings.subjects[slot.subject]} · {dayLabel(date)} ·{' '}
          {strings.pages.teacherToday.period(slot.period)}
        </p>
        <p className={styles.preparingTitle}>{s.preparingNote}</p>
        <p className={styles.preparingLead}>{s.preparingLead}</p>
      </div>
      <span className={styles.preparingChip}>{s.statusPreparing}</span>
    </li>
  );
}

function CatchupBoxes({ done }: { done: number }) {
  const filled = Math.min(BOX_GOAL, done);
  const colors = ['math', 'sci', 'stuck', 'math', 'sci'] as const;
  return (
    <section className={styles.boxesCard} aria-labelledby="boxes-title">
      <h2 id="boxes-title" className={styles.boxesTitle}>
        {s.boxesTitle}
      </h2>
      <div className={styles.boxesRow} aria-hidden="true">
        {Array.from({ length: BOX_GOAL }, (_, i) => (
          <span
            key={i}
            className={styles.box}
            data-filled={i < filled ? 'true' : undefined}
            data-tone={i < filled ? colors[i] : undefined}
          />
        ))}
      </div>
      <p className={styles.boxesCaption}>{s.boxesCaption(done)}</p>
    </section>
  );
}

export default function StudentPackages() {
  const flags = useOutletContext<Record<string, boolean>>();
  const { id = '' } = useParams();
  const [filter, setFilter] = useState<FilterKey>('all');
  const { state, retry } = useApi(() => loadStudentHub(id), [id]);

  const cards = state.status === 'ready' ? state.data.cards : [];
  const preparingSlots = state.status === 'ready' ? state.data.preparingSlots : [];
  const studentName = state.status === 'ready' ? state.data.studentName : null;
  const missedDate = state.status === 'ready' ? state.data.missedDate : DEMO_DATE;

  const doneCount = cards.filter((c) => c.state === 'done').length;
  const pendingCount = cards.filter((c) => c.state !== 'done').length + preparingSlots.length;
  const totalMissed = cards.length + preparingSlots.length;

  const visibleCards =
    filter === 'done'
      ? cards.filter((c) => c.state === 'done')
      : filter === 'pending'
        ? cards.filter((c) => c.state !== 'done')
        : cards;
  const showPreparing = filter !== 'done' && preparingSlots.length > 0;

  return (
    <div className={styles.page}>
      <header className={styles.hero}>
        <div className={styles.heroCopy}>
          <p className={styles.greeting}>
            {studentName ? s.greeting(studentName) : strings.pages.studentPackage.title}
          </p>
          <h1 className={styles.title}>{s.title}</h1>
          <p className={styles.lead}>
            {pendingCount > 0
              ? `${s.waitingCount(pendingCount)} · ${s.waitingMinutes(pendingCount * EST_MINUTES)}`
              : s.lead}
          </p>
        </div>
        <div className={styles.mascotWrap}>
          <Mascot size={92} variant="lid" />
        </div>
      </header>

      {state.status === 'ready' && totalMissed > 0 ? (
        <section className={styles.statsStrip} aria-label={s.absenceListTitle}>
          <div className={styles.statBox} data-tone="neutral">
            <strong>{totalMissed}</strong>
            <span>{s.statsTotal}</span>
          </div>
          <div className={styles.statBox} data-tone="done">
            <strong>{doneCount}</strong>
            <span>{s.statsDone}</span>
          </div>
          <div className={styles.statBox} data-tone="pending">
            <strong>{pendingCount}</strong>
            <span>{s.statsPending}</span>
          </div>
        </section>
      ) : null}

      <div className={styles.layout}>
        <div className={styles.mainCol}>
          {state.status === 'loading' ? <LoadingState /> : null}
          {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}

          {state.status === 'ready' && totalMissed === 0 ? (
            <EmptyState title={s.empty}>{s.emptyHint}</EmptyState>
          ) : null}

          {state.status === 'ready' && totalMissed > 0 ? (
            <>
              <div className={styles.filterBar} role="tablist" aria-label={s.filterLabel}>
                {(
                  [
                    ['all', `${s.filterAll} (${totalMissed})`],
                    ['pending', `${s.filterPending} (${pendingCount})`],
                    ['done', `${s.filterDone} (${doneCount})`],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={filter === key}
                    className={`${styles.filterTab} ${filter === key ? styles.filterActive : ''}`}
                    onClick={() => setFilter(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {visibleCards.length === 0 && !showPreparing ? (
                <EmptyState title={filter === 'done' ? s.filterEmptyDone : s.filterEmptyPending} />
              ) : (
                <ul className={styles.list} aria-label={s.listLabel}>
                  {visibleCards.map((card) => (
                    <PackageCard
                      key={card.package_id}
                      studentId={id}
                      card={card}
                      offline={flags?.offline}
                    />
                  ))}
                  {showPreparing
                    ? preparingSlots.map((slot) => (
                        <PreparingCard key={slot.slot_id} slot={slot} date={missedDate} />
                      ))
                    : null}
                </ul>
              )}
            </>
          ) : null}
        </div>

        <aside className={styles.sideCol}>
          <CatchupBoxes done={doneCount} />

          <section className={styles.coursesCard}>
            <h2 className={styles.coursesTitle}>{s.coursesCtaTitle}</h2>
            <p className={styles.coursesDesc}>{s.coursesCtaDesc}</p>
            <Link
              className={styles.coursesBtn}
              to={`/student/${encodeURIComponent(id)}/lessons`}
            >
              {s.coursesCtaBtn} →
            </Link>
          </section>

          <section className={styles.fenlabCard}>
            <h2 className={styles.fenlabTitle}>{s.fenlabCtaTitle}</h2>
            <p className={styles.fenlabDesc}>{s.fenlabCtaDesc}</p>
            <Link
              className={styles.fenlabBtn}
              to={`/student/${encodeURIComponent(id)}/lab`}
            >
              {s.fenlabCtaBtn} →
            </Link>
          </section>

          {flags?.journey ? (
            <Link
              className={styles.journeyBtn}
              to={'/student/' + encodeURIComponent(id) + '/journey'}
            >
              {strings.journey.open} →
            </Link>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
