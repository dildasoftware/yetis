import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError, deleteNote, generatePackage, postNote } from '../api/client';
import type { AbsentStudent, MissedSlot, PackageRef } from '../api/types';
import {
  detectOutcomeFromText,
  formatTopicNote,
  linksForOutcome,
  outcomesBySubject,
  type CurriculumOutcome,
} from '../lib/curriculum';
import { strings } from '../lib/strings';
import { IconHomework, IconLab, IconVideo } from './Icons';
import { ErrorState } from './StateViews';
import { StatusBadge } from './StatusBadge';
import styles from './LessonSlotRow.module.css';

// Not uzunluğu sınırları belgedeki LessonNote şemasından (5–280 karakter).
const NOTE_MIN = 5;
const NOTE_MAX = 280;
// Sunucu tek istekte eşleştirir, üretir ve denetler; arayüz aşamaları bu aralıkla ilerletir.
// Yüzde göstermiyoruz: aşama adı yalnız "şu an ne oluyor olabilir" bilgisidir.
const STAGE_STEP_MS = 2500;

const t = strings.pages.teacherToday;

type NoteCheck = 'empty' | 'tooShort' | 'ok';
type InputMode = 'note' | 'topic';

/** Boş not geçerlidir (haftalık plan konusu kullanılır); 1–4 karakter geçersizdir. */
function checkNote(text: string): NoteCheck {
  const length = text.trim().length;
  if (length === 0) return 'empty';
  return length < NOTE_MIN ? 'tooShort' : 'ok';
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2);
}

function AbsentList({ students }: { students: AbsentStudent[] }) {
  return (
    <ul className={styles.people} aria-label={t.absentLabel}>
      {students.map((student) => (
        <li
          key={student.id}
          className={`${styles.person} ${student.over_threshold ? styles.personGuidance : ''}`}
        >
          <span className={styles.avatar} aria-hidden="true">
            {initials(student.display_name)}
          </span>
          <span>{student.display_name}</span>
          {student.over_threshold ? (
            <span className={styles.guidanceTag}>{strings.status.progress.guidance}</span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function PackageState({ pkg }: { pkg: PackageRef }) {
  return (
    <div className={styles.packageRow}>
      <span className="visually-hidden">{t.packageLabel}</span>
      {pkg.verdict ? (
        <StatusBadge kind={pkg.verdict} />
      ) : (
        <span className={styles.plainStatus}>{strings.status.packageStatus[pkg.status]}</span>
      )}
      <Link className={styles.primary} to={`/teacher/package/${encodeURIComponent(pkg.id)}`}>
        {t.openPackage}
      </Link>
    </div>
  );
}

function CatchupPreview({ outcome }: { outcome: CurriculumOutcome }) {
  const links = linksForOutcome(outcome.id);
  const videoCount = links.filter((link) => link.kind !== 'simulation_embed').length;
  const labs = links.filter((link) => link.kind === 'simulation_embed');
  return (
    <div className={styles.previewStrip} aria-label={t.studentWillSee}>
      <p className={styles.previewLabel}>
        <span>{t.studentWillSee}</span>
        <strong>
          {outcome.id} · {outcome.shortTitle}
        </strong>
      </p>
      <ul className={styles.previewModules}>
        <li className={styles.previewChip} data-kind="video">
          <IconVideo size={14} />
          <span>{t.moduleVideo}</span>
          <small>{videoCount > 0 ? t.moduleCount(videoCount) : t.moduleOutcomeGuide}</small>
        </li>
        {labs.length > 0 ? (
          <li className={styles.previewChip} data-kind="lab">
            <IconLab size={14} />
            <span>{t.moduleLab}</span>
            <small>{labs[0].title}</small>
          </li>
        ) : null}
        <li className={styles.previewChip} data-kind="homework">
          <IconHomework size={14} />
          <span>{t.moduleHomework}</span>
          <small>{t.moduleReady}</small>
        </li>
      </ul>
    </div>
  );
}

function Stages({ active }: { active: number }) {
  return (
    <ol className={styles.stages} aria-label={t.stagesLabel}>
      {t.stages.map((name, index) => {
        const state = index < active ? 'done' : index === active ? 'active' : 'pending';
        const label =
          state === 'done' ? t.stageDone : state === 'active' ? t.stageActive : t.stagePending;
        return (
          <li key={name} className={styles.stage} data-state={state}>
            <span className={styles.stageMark} aria-hidden="true">
              {state === 'done' ? '✓' : index + 1}
            </span>
            <span className={styles.stageCopy}>
              <strong>{name}</strong>
              <span className={styles.stageState}>{label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function useStage(running: boolean) {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    if (!running) return;
    const last = t.stages.length - 1;
    const timer = setInterval(() => setStage((n) => Math.min(n + 1, last)), STAGE_STEP_MS);
    return () => {
      clearInterval(timer);
      setStage(0);
    };
  }, [running]);
  return stage;
}

interface NoteFormProps {
  slot: MissedSlot;
  date: string;
}

function NoteForm({ slot, date }: NoteFormProps) {
  const navigate = useNavigate();
  const ids = useId();
  const [mode, setMode] = useState<InputMode>('note');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [text, setText] = useState(slot.note?.text ?? '');
  const mayHaveSavedNote = useRef(slot.note !== null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const stage = useStage(busy);
  const check = checkNote(text);
  const helpId = `${ids}-help`;

  const subjectOutcomes = useMemo(() => outcomesBySubject(slot.subject), [slot.subject]);
  const matchedOutcome = useMemo(() => {
    if (selectedTopicId) {
      return subjectOutcomes.find((o) => o.id === selectedTopicId);
    }
    return detectOutcomeFromText(text, slot.subject);
  }, [selectedTopicId, subjectOutcomes, text, slot.subject]);

  function selectTopic(outcomeId: string) {
    setSelectedTopicId(outcomeId);
    const chosen = subjectOutcomes.find((o) => o.id === outcomeId);
    if (chosen) {
      setText(formatTopicNote(chosen));
    }
  }

  async function prepare() {
    if (busy || check === 'tooShort') return;
    setBusy(true);
    setError(null);
    try {
      if (check === 'ok') {
        // Yanıt kaybolsa bile sunucu notu kaydetmiş olabilir.
        mayHaveSavedNote.current = true;
        await postNote({ slot_id: slot.slot_id, date, text: text.trim() });
      } else if (mayHaveSavedNote.current) {
        await deleteNote(slot.slot_id, date);
        mayHaveSavedNote.current = false;
      }
      const pkg = await generatePackage({ slot_id: slot.slot_id, date });
      navigate(`/teacher/package/${encodeURIComponent(pkg.id)}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError('UNKNOWN', String(caught)));
      setBusy(false);
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault();
        void prepare();
      }}
    >
      <div className={styles.modeSwitch} role="group" aria-label={t.modeSwitchLabel}>
        <button
          type="button"
          className={`${styles.modeBtn} ${mode === 'note' ? styles.modeActive : ''}`}
          aria-pressed={mode === 'note'}
          onClick={() => setMode('note')}
          disabled={busy}
        >
          {t.modeNote}
        </button>
        <button
          type="button"
          className={`${styles.modeBtn} ${mode === 'topic' ? styles.modeActive : ''}`}
          aria-pressed={mode === 'topic'}
          onClick={() => setMode('topic')}
          disabled={busy}
        >
          {t.modeTopic}
        </button>
      </div>

      {mode === 'topic' ? (
        <div className={styles.topicPicker}>
          <label className={styles.label} htmlFor={`${ids}-topic`}>
            {t.topicSelectLabel}
          </label>
          <select
            id={`${ids}-topic`}
            className={styles.topicSelect}
            value={selectedTopicId}
            disabled={busy}
            onChange={(event) => selectTopic(event.target.value)}
          >
            <option value="">{t.topicSelectPlaceholder}</option>
            {subjectOutcomes.map((outcome) => (
              <option key={outcome.id} value={outcome.id}>
                {outcome.id} — {outcome.shortTitle}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <label className={styles.label} htmlFor={`${ids}-note`}>
        {t.noteLabel}
      </label>
      <textarea
        id={`${ids}-note`}
        className={styles.note}
        value={text}
        maxLength={NOTE_MAX}
        rows={3}
        placeholder={t.notePlaceholder}
        aria-describedby={helpId}
        aria-invalid={check === 'tooShort'}
        disabled={busy}
        onChange={(event) => {
          setSelectedTopicId('');
          setText(event.target.value);
        }}
      />

      {matchedOutcome ? <CatchupPreview outcome={matchedOutcome} /> : null}

      <div className={styles.formFooter}>
        <p id={helpId} className={styles.help}>
          <span className={styles.count}>{t.noteCount(text.length, NOTE_MAX)}</span>
          {check === 'tooShort' ? (
            <span className={styles.reason}>{t.noteTooShort(NOTE_MIN)}</span>
          ) : check === 'empty' ? (
            <span>{t.noteEmptyHint}</span>
          ) : null}
          <span>{t.notePrivacy}</span>
        </p>
        <button
          type="submit"
          className={styles.primary}
          disabled={busy || check === 'tooShort'}
          aria-describedby={helpId}
        >
          {busy ? t.preparing : t.prepare}
        </button>
      </div>
      <div aria-live="polite">
        <Stages active={busy ? stage : -1} />
      </div>
      {error ? <ErrorState error={error} onRetry={() => void prepare()} /> : null}
    </form>
  );
}

interface LessonSlotRowProps {
  slot: MissedSlot;
  date: string;
}

/** Bir ders saati: gelemeyenler, not alanı / konu seçici ve paket hazırlama ya da hazır paketin durumu. */
export function LessonSlotRow({ slot, date }: LessonSlotRowProps) {
  const headingId = useId();
  const timeRange = t.periodTimes[slot.period];
  const isApproved = slot.package?.status === 'approved';
  return (
    <article
      id={`slot-${slot.slot_id}`}
      className={`${styles.row} ${isApproved ? styles.rowCompact : ''}`}
      data-subject={slot.subject}
      aria-labelledby={headingId}
    >
      <header className={styles.head}>
        <span className={styles.period} aria-hidden="true">
          {slot.period}
        </span>
        <div className={styles.headCopy}>
          <h3 id={headingId} className={styles.subject}>
            {strings.subjects[slot.subject]} · {t.period(slot.period)}
          </h3>
          <p className={styles.meta}>
            {timeRange ? `${timeRange} · ` : ''}
            {t.absentCount(slot.absent_students.length)}
          </p>
        </div>
        {isApproved ? (
          <Link
            className={styles.approvedPill}
            to={`/teacher/package/${encodeURIComponent(slot.package!.id)}`}
          >
            {t.approvedBadge}
          </Link>
        ) : (
          <span className={styles.absentPill}>{t.absentCount(slot.absent_students.length)}</span>
        )}
      </header>
      {isApproved ? null : (
        <div className={styles.body}>
          <AbsentList students={slot.absent_students} />
          {slot.package ? (
            <PackageState pkg={slot.package} />
          ) : (
            <NoteForm slot={slot} date={date} />
          )}
        </div>
      )}
    </article>
  );
}
