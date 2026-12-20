import { useContext, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { getClass, getMissed } from '../api/client';
import type { MissedSlot, ProgressState, StudentPackageCard } from '../api/types';
import { IconLab, IconMath, IconScience, IconVideo } from '../components/Icons';
import { studentCards } from '../lib/studentCards';
import { ChatLauncherSlot } from '../components/ChatLauncherSlot';
import { ReturnPlan } from '../components/ReturnPlan';
import { SkillIslandFrame } from '../components/SkillIslandFrame';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { StateMark } from '../components/StateMark';
import { StatusBadge } from '../components/StatusBadge';
import { useApi } from '../hooks/useApi';
import { linksForOutcome } from '../lib/curriculum';
import { DEMO_CLASS_ID, DEMO_DATE } from '../lib/demo';
import { strings } from '../lib/strings';
import styles from './StudentPackages.module.css';

const s = strings.pages.studentPackages;
const EST_MINUTES = 7;
const QUESTIONS_PER_PACKAGE = 3;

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
    studentCards(studentId),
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
  const flags = useOutletContext<Record<string, boolean>>();
  const solved = card.question_states
    ? Object.values(card.question_states).filter((state) => state === 'done' || state === 'stuck')
        .length
    : card.solved_question_ids?.length;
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
        {solved !== undefined && (
          <div className={styles.questionProgress}>
            {strings.journey.questions(solved)}
            <div
              className={styles.segments}
              role="progressbar"
              aria-label={card.topic}
              aria-valuenow={solved}
              aria-valuemin={0}
              aria-valuemax={QUESTIONS_PER_PACKAGE}
              aria-valuetext={strings.journey.questions(solved)}
            >
              {Array.from({ length: QUESTIONS_PER_PACKAGE }, (_, index) => (
                <span key={index} data-filled={index < solved} aria-hidden="true" />
              ))}
            </div>
          </div>
        )}
        <Link className={styles.cta} to={href}>
          {actionLabel(card.state)}
        </Link>
        {flags?.journey && card.state === 'in_progress' && (
          <Link
            to={`/student/${encodeURIComponent(studentId)}/journey?package=${encodeURIComponent(card.package_id)}`}
          >
            {strings.journey.open} · {s.resume}
          </Link>
        )}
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

function LessonBoxes({ cards }: { cards: StudentPackageCard[] }) {
  return (
    <section className={styles.boxesCard} aria-labelledby="boxes-title">
      <h2 className={styles.boxesTitle} id="boxes-title">
        {s.boxes}
      </h2>
      <ul className={styles.boxesRow} aria-label={s.boxes}>
        {cards.map((card) => (
          <li
            key={card.package_id}
            title={`${card.topic} · ${strings.status.progress[card.state]}`}
          >
            <StateMark state={card.state} size={36} />
            <span className="visually-hidden">
              {card.topic} · {strings.status.progress[card.state]}
            </span>
          </li>
        ))}
      </ul>
      <p className={styles.boxesCaption}>
        {strings.journey.completed(
          cards.filter((card) => card.state === 'done').length,
          cards.length,
        )}
      </p>
    </section>
  );
}

export default function StudentPackages() {
  const chatSlotRef = useContext(ChatLauncherSlot);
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
        <div ref={chatSlotRef} className={styles.mascotWrap} />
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
          {flags?.return_plan && <ReturnPlan student={id} />}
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

          <section className={styles.coursesCard}>
            <div className={styles.coursesCopy}>
              <h2 className={styles.coursesTitle}>{s.coursesCtaTitle}</h2>
              <p className={styles.coursesDesc}>{s.coursesCtaDesc}</p>
            </div>
            <Link className={styles.coursesBtn} to={`/student/${encodeURIComponent(id)}/lessons`}>
              {s.coursesCtaBtn} →
            </Link>
          </section>
        </div>

        <aside className={styles.sideCol}>
          {state.status === 'ready' && cards.length > 0 && <LessonBoxes cards={cards} />}

          <section className={styles.fenlabCard}>
            <h2 className={styles.fenlabTitle}>{s.fenlabCtaTitle}</h2>
            <p className={styles.fenlabDesc}>{s.fenlabCtaDesc}</p>
            <Link className={styles.fenlabBtn} to={`/student/${encodeURIComponent(id)}/lab`}>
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

      <SkillIslandFrame />
    </div>
  );
}
