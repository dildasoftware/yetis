import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ApiError,
  approvePackage,
  generatePackage,
  getPackage,
  getParentMessage,
  rejectPackage,
  updatePackage,
} from '../api/client';
import type { Package, Question } from '../api/types';
import { CheckList } from '../components/CheckList';
import { HighlightedText } from '../components/HighlightedText';
import {
  IconAlert,
  IconCheck,
  IconHomework,
  IconLab,
  IconSearch,
  IconVideo,
} from '../components/Icons';
import { QuestionEditor } from '../components/QuestionEditor';
import { SmsApproval } from '../components/SmsApproval';
import { ErrorState, LoadingState } from '../components/StateViews';
import { StatusBadge } from '../components/StatusBadge';
import { useApi } from '../hooks/useApi';
import { findOutcome, linksForOutcome } from '../lib/curriculum';
import { DEMO_STUDENT_ID } from '../lib/demo';
import {
  findRanges,
  firstAnchors,
  listFindings,
  suggestAnswer,
  type FindingRef,
} from '../lib/findings';
import { strings } from '../lib/strings';
import { addReadingHeadings } from '../lib/guidedReading';
import styles from './PackageReview.module.css';

const r = strings.pages.packageReview;
const LETTERS = ['A', 'B', 'C', 'D'];

const asApiError = (error: unknown) =>
  error instanceof ApiError ? error : new ApiError('UNKNOWN', String(error));

/** Ekrandaki sırayla metinler: özet, sonra her sorunun metni ve seçenekleri. */
function packageTexts(pkg: Package): [string, string][] {
  const texts: [string, string][] = [['summary', pkg.summary]];
  pkg.questions.forEach((question, q) => {
    texts.push([`q${q}`, question.text]);
    question.choices.forEach((choice, c) => texts.push([`q${q}c${c}`, choice]));
  });
  return texts;
}

function cleanQuestion(question: Question): Question {
  return { ...question, steps: question.steps.map((step) => step.trim()).filter(Boolean) };
}

function summaryStats(summary: string) {
  const words = summary.trim().split(/\s+/).filter(Boolean).length;
  const sentences = summary
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean).length;
  return { words, avg: sentences > 0 ? Math.round(words / sentences) : words };
}

function ReviewHeader({ pkg, findingCount }: { pkg: Package; findingCount: number }) {
  const verdict = pkg.quality?.verdict;
  const bannerTone = verdict === 'PASS' ? 'pass' : verdict === 'REJECT' ? 'reject' : 'review';
  const bannerTitle =
    verdict === 'PASS'
      ? r.bannerPass
      : verdict === 'REJECT'
        ? r.bannerReject
        : r.bannerReview(findingCount);

  return (
    <div className={styles.headerWrap}>
      <Link to="/teacher" className={styles.back}>
        ← {r.backToToday}
      </Link>

      <header className={styles.banner} data-tone={bannerTone}>
        <div className={styles.bannerCopy}>
          <p className={styles.bannerMeta}>
            <span>
              {strings.subjects[pkg.subject]} · {pkg.date} ·{' '}
            </span>
            <span>{r.version(pkg.version)}</span>
            {pkg.quality ? (
              <>
                <span> · </span>
                <span>{r.checkedMode[pkg.quality.mode]}</span>
              </>
            ) : null}
          </p>
          <h1 className={styles.bannerSrTitle}>{r.title}</h1>
          <p className={styles.title}>{bannerTitle}</p>
          <p className={styles.bannerLead}>{r.bannerLead}</p>
        </div>
        <div className={styles.decisionBadge}>
          <span className={styles.decisionIcon} aria-hidden="true">
            {verdict === 'PASS' ? (
              <IconCheck size={20} />
            ) : verdict === 'REJECT' ? (
              <IconAlert size={20} />
            ) : (
              <IconSearch size={19} />
            )}
          </span>
          <div>
            <small>{r.bannerDecision}</small>
            <span className="visually-hidden">{r.verdictLabel}</span>
            {verdict ? <StatusBadge kind={verdict} size="sm" /> : null}
          </div>
        </div>
      </header>
    </div>
  );
}

function OutcomeCard({ pkg }: { pkg: Package }) {
  const { match } = pkg;
  const outcome = findOutcome(match.outcome_id);
  const links = outcome ? linksForOutcome(outcome.id) : [];
  const videoCount = links.filter((link) => link.kind !== 'simulation_embed').length;
  const labs = links.filter((link) => link.kind === 'simulation_embed');
  const t = strings.pages.teacherToday;
  return (
    <section className={styles.card} aria-labelledby="outcome-title">
      <div className={styles.outcomeRow}>
        <span className={styles.codePill}>{match.outcome_id ?? r.outcomeNone}</span>
        <div className={styles.outcomeCopy}>
          <h2 id="outcome-title" className={styles.outcomeTitle}>
            {outcome ? outcome.text : r.outcomeTitle}
            {match.is_estimated ? <span className={styles.estimated}>{r.estimated}</span> : null}
          </h2>
          {match.evidence_quote ? (
            <p className={styles.quote}>
              <span className={styles.muted}>{r.evidenceLabel}: </span>
              <mark className={styles.quoteMark}>{match.evidence_quote}</mark>
            </p>
          ) : null}
        </div>
      </div>
      {outcome ? (
        <div className={styles.unlockStrip}>
          <span className={styles.unlockLabel}>{r.unlocksTitle}:</span>
          <span className={styles.unlockChip} data-kind="video">
            <IconVideo size={13} />
            <span>
              {t.moduleVideo}
              {videoCount > 0 ? ` (${videoCount})` : ''}
            </span>
          </span>
          {labs.length > 0 ? (
            <span className={styles.unlockChip} data-kind="lab">
              <IconLab size={13} />
              <span>{t.moduleLab}</span>
            </span>
          ) : null}
          <span className={styles.unlockChip} data-kind="homework">
            <IconHomework size={13} />
            <span>{t.moduleHomework}</span>
          </span>
        </div>
      ) : null}
    </section>
  );
}

interface ViewProps {
  pkg: Package;
  findings: FindingRef[];
  anchors: Map<string, Set<string>>;
}

function QuestionCardView({ pkg, findings, anchors, index }: ViewProps & { index: number }) {
  const question = pkg.questions[index];
  const answerBad = findings.some(
    (f) => f.check === 'ANSWER' && question.choices.includes(f.evidence),
  );
  const keyUnconfirmed = findings.some((f) => f.check === 'ANSWER' && f.evidence === question.text);
  const hasAnyFinding = findings.some(
    (f) =>
      f.evidence.includes(question.text) || question.choices.some((c) => f.evidence.includes(c)),
  );
  const text = (id: string, value: string) => (
    <HighlightedText text={value} findings={findings} anchors={anchors.get(id) ?? new Set()} />
  );
  return (
    <article className={styles.card}>
      <div className={styles.questionHead}>
        <h3 className={styles.questionTitle}>
          {r.questionTitle(index + 1)} · {text(`q${index}`, question.text)}
        </h3>
        {!hasAnyFinding ? <span className={styles.cleanTag}>{r.noFindings}</span> : null}
      </div>
      <ol className={styles.choiceGrid}>
        {question.choices.map((choice, c) => {
          const isKey = c === question.answer_index;
          return (
            <li
              key={c}
              className={styles.choiceCard}
              data-choice={LETTERS[c]}
              data-key={isKey ? 'true' : undefined}
              data-bad={isKey && answerBad ? 'true' : undefined}
            >
              <span className={styles.letter} aria-hidden="true">
                {LETTERS[c]}
              </span>
              <span className={styles.choiceText}>{text(`q${index}c${c}`, choice)}</span>
              {isKey ? (
                <span className={styles.keyTag}>
                  {answerBad ? r.keyWrong : keyUnconfirmed ? r.keyUnconfirmed : `✓ ${r.answerKey}`}
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
      <p className={styles.hintBar}>
        <strong>{r.hintLabel}:</strong> {question.hint}
      </p>
      <details className={styles.stepsDetails}>
        <summary>{r.stepsLabel}</summary>
        <ol>
          {question.steps.map((step, s) => (
            <li key={s}>{step}</li>
          ))}
        </ol>
      </details>
    </article>
  );
}

interface EditorProps {
  draft: Package;
  select: string | null;
  busy: boolean;
  onChange: (draft: Package) => void;
  onSave: () => void;
  onCancel: () => void;
}

function PackageEditor({ draft, select, busy, onChange, onSave, onCancel }: EditorProps) {
  const summaryRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const area = summaryRef.current;
    if (!area) return;
    area.focus();
    const range = select
      ? findRanges(area.value, [{ key: 's', check: 'VISUAL', message: '', evidence: select }])[0]
      : null;
    if (range) area.setSelectionRange(range.start, range.end);
    // Yalnız düzenleme açılınca seç; yazarken seçim değişmesin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const setQuestion = (index: number, question: Question) =>
    onChange({ ...draft, questions: draft.questions.map((q, i) => (i === index ? question : q)) });
  return (
    <form
      className={styles.editForm}
      onSubmit={(event) => {
        event.preventDefault();
        onSave();
      }}
    >
      <label className={styles.field}>
        <span className={styles.cardTitle}>{r.summaryTitle}</span>
        <textarea
          ref={summaryRef}
          rows={6}
          value={draft.summary}
          onChange={(event) => onChange({ ...draft, summary: event.target.value })}
        />
      </label>
      <button
        type="button"
        className={styles.secondary}
        disabled={addReadingHeadings(draft.summary) === draft.summary}
        onClick={() => {
          onChange({ ...draft, summary: addReadingHeadings(draft.summary) });
          summaryRef.current?.focus();
        }}
      >
        {strings.guided.add}
      </button>
      <small>{strings.guided.instructions}</small>
      {draft.questions.map((question, index) => (
        <QuestionEditor
          key={question.id}
          number={index + 1}
          question={question}
          onChange={(next) => setQuestion(index, next)}
          classes={styles}
        />
      ))}
      <div className={styles.row}>
        <button type="submit" className={styles.primary} disabled={busy}>
          {busy ? r.saving : r.save}
        </button>
        <button type="button" className={styles.secondary} onClick={onCancel} disabled={busy}>
          {r.cancelEdit}
        </button>
      </div>
    </form>
  );
}

interface DecisionProps {
  pkg: Package;
  busy: boolean;
  onApprove: () => void;
  onReject: (reason: string) => void;
  onRegenerate: () => void;
}

function Decision({ pkg, busy, onApprove, onReject, onRegenerate }: DecisionProps) {
  const [ack, setAck] = useState(false);
  const [reason, setReason] = useState('');
  const verdict = pkg.quality?.verdict;
  if (pkg.status === 'approved') return <p className={styles.done}>✓ {r.approved}</p>;
  if (pkg.status === 'rejected') {
    return (
      <div className={styles.decision}>
        <p className={styles.muted}>{r.rejected}</p>
        <button type="button" className={styles.secondary} disabled={busy} onClick={onRegenerate}>
          {busy ? r.regenerating : r.regenerate}
        </button>
      </div>
    );
  }
  return (
    <div className={styles.decision}>
      {verdict === 'REJECT' ? (
        <p className={styles.blocked}>
          {pkg.quality?.checks.some((check) => check.id === 'ANSWER' && check.status === 'FAIL')
            ? r.answerBlocked
            : r.approveBlocked}
        </p>
      ) : null}
      {verdict === 'REVIEW' ? <p className={styles.reviewNotice}>{r.fixToApprove}</p> : null}
      {verdict === 'REVIEW' ? (
        <label className={styles.ack}>
          <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
          <span>{r.acknowledge}</span>
        </label>
      ) : null}
      {verdict === 'PASS' || verdict === 'REVIEW' ? (
        <button
          type="button"
          className={styles.primary}
          disabled={busy || (verdict === 'REVIEW' && !ack)}
          onClick={onApprove}
        >
          {verdict === 'REVIEW' ? r.approveWithWarnings : r.approve}
        </button>
      ) : null}
      <details className={styles.moreActions}>
        <summary>
          {r.reject} / {r.regenerate}
        </summary>
        <div className={styles.moreBody}>
          <button type="button" className={styles.secondary} disabled={busy} onClick={onRegenerate}>
            {busy ? r.regenerating : r.regenerate}
          </button>
          <label className={styles.field}>
            <span>{r.rejectLabel}</span>
            <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <button
            type="button"
            className={styles.secondary}
            disabled={busy || reason.trim().length === 0}
            onClick={() => onReject(reason.trim())}
          >
            {r.reject}
          </button>
        </div>
      </details>
    </div>
  );
}

function Delivery({ pkg }: { pkg: Package }) {
  const ready = pkg.status === 'approved';
  const id = encodeURIComponent(pkg.id);
  const links: [string, string][] = [
    [`/print/${id}`, r.print],
    [`/student/${DEMO_STUDENT_ID}/package/${id}`, r.studentPreview],
  ];
  return (
    <div className={styles.delivery}>
      <div className={styles.deliveryGrid}>
        {links.map(([to, label]) =>
          ready ? (
            <Link key={to} to={to} className={styles.deliveryBtn}>
              {label}
            </Link>
          ) : (
            <span key={to} className={styles.disabledLink} aria-disabled="true">
              {label}
            </span>
          ),
        )}
      </div>
      {ready ? null : <p className={styles.muted}>{r.deliveryLocked}</p>}
    </div>
  );
}

function ParentPreview({ packageId }: { packageId: string }) {
  const { state } = useApi(() => getParentMessage(packageId, DEMO_STUDENT_ID), [packageId]);
  if (state.status !== 'ready') return null;
  return (
    <section className={styles.smsCard} aria-labelledby="parent-title">
      <h2 id="parent-title" className={styles.cardTitle}>
        {r.parentSmsTitle}
      </h2>
      <p className={styles.sms}>{state.data.text}</p>
      <p className={styles.smsMeta}>{r.parentSmsMeta(state.data.char_count)}</p>
    </section>
  );
}

function useReview(initial: Package) {
  const [pkg, setPkg] = useState(initial);
  const [draft, setDraft] = useState<Package | null>(null);
  const [select, setSelect] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function run(action: () => Promise<Package>) {
    setBusy(true);
    setError(null);
    try {
      setPkg(await action());
      setDraft(null);
    } catch (caught) {
      setError(asApiError(caught));
    } finally {
      setBusy(false);
    }
  }

  const save = (next: Package) =>
    run(() => updatePackage(next.id, { ...next, questions: next.questions.map(cleanQuestion) }));
  const startEdit = (evidence: string | null = null) => {
    setSelect(evidence);
    setDraft(structuredClone(pkg));
  };
  return {
    pkg,
    draft,
    select,
    busy,
    error,
    setDraft,
    save,
    startEdit,
    cancelEdit: () => setDraft(null),
    approve: () =>
      run(() =>
        approvePackage(pkg.id, { acknowledged_warnings: pkg.quality?.verdict === 'REVIEW' }),
      ),
    reject: (reason: string) => run(() => rejectPackage(pkg.id, reason)),
    regenerate: () =>
      run(() =>
        generatePackage(
          { slot_id: pkg.slot_id, date: pkg.date },
          true,
          pkg.id.startsWith('RP-') ? pkg.id : undefined,
        ),
      ),
  };
}

function jumpTo(finding: FindingRef) {
  const target = document.getElementById(`finding-${finding.key}`);
  target?.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
  target?.focus();
}

function ReviewBody({ initial }: { initial: Package }) {
  const review = useReview(initial);
  const { pkg, draft } = review;
  const findings = listFindings(pkg);
  const anchors = firstAnchors(packageTexts(pkg), findings);
  const locatable = new Set([...anchors.values()].flatMap((set) => [...set]));
  const editable = pkg.status === 'review' || pkg.status === 'draft';
  const stats = summaryStats(pkg.summary);

  const action = (finding: FindingRef) => {
    if (!editable || draft) return null;
    if (finding.check === 'ANSWER') {
      const suggestion = suggestAnswer(pkg.questions, finding);
      if (!suggestion) return null;
      const apply = () => {
        const questions = pkg.questions.map((q, i) =>
          i === suggestion.questionIndex ? { ...q, answer_index: suggestion.answerIndex } : q,
        );
        void review.save({ ...pkg, questions });
      };
      return (
        <button
          type="button"
          className={styles.apply}
          onClick={apply}
          disabled={review.busy}
          title={r.applyAnswerHint}
        >
          {r.applySuggestion}
        </button>
      );
    }
    if (finding.check === 'VISUAL' && findRanges(pkg.summary, [finding]).length > 0) {
      return (
        <button
          type="button"
          className={styles.apply}
          onClick={() => review.startEdit(finding.evidence)}
          title={r.applyVisualHint}
        >
          {r.applySuggestion}
        </button>
      );
    }
    return null;
  };

  return (
    <div className={styles.page}>
      <ReviewHeader pkg={pkg} findingCount={findings.length} />
      {review.error ? <ErrorState error={review.error} /> : null}
      <div className={styles.layout}>
        <div className={styles.main}>
          <OutcomeCard pkg={pkg} />

          {draft ? (
            <section className={styles.card} aria-label={r.summaryTitle}>
              <PackageEditor
                draft={draft}
                select={review.select}
                busy={review.busy}
                onChange={review.setDraft}
                onSave={() => void review.save(draft)}
                onCancel={review.cancelEdit}
              />
            </section>
          ) : (
            <>
              <section className={styles.card} aria-label={r.summaryTitle}>
                <div className={styles.summaryHead}>
                  <h2 className={styles.cardTitle}>{r.summaryTitle}</h2>
                  <div className={styles.summaryTools}>
                    <span className={styles.statChip}>{r.wordCount(stats.words)}</span>
                    <span className={styles.statChip}>{r.avgSentence(stats.avg)}</span>
                    {editable ? (
                      <button
                        type="button"
                        className={styles.editButton}
                        onClick={() => review.startEdit()}
                      >
                        {r.edit}
                      </button>
                    ) : null}
                  </div>
                </div>
                <p className={styles.summary}>
                  <HighlightedText
                    text={pkg.summary}
                    findings={findings}
                    anchors={anchors.get('summary') ?? new Set()}
                  />
                </p>
              </section>

              {pkg.questions.map((question, index) => (
                <QuestionCardView
                  key={question.id}
                  index={index}
                  pkg={pkg}
                  findings={findings}
                  anchors={anchors}
                />
              ))}
            </>
          )}
        </div>

        <aside className={styles.side}>
          {pkg.quality ? (
            <section className={styles.gateCard} aria-labelledby="checks-title">
              <h2 id="checks-title" className={styles.gateSrTitle}>
                {r.checksTitle}
              </h2>
              <p className={styles.gateTitle}>{r.gateTitle}</p>
              <p className={styles.gateNote}>{r.gateNote}</p>
              <div className={styles.gateBar} aria-hidden="true">
                {pkg.quality.checks.map((c) => (
                  <span key={c.id} data-status={c.status} />
                ))}
              </div>
              <CheckList
                checks={pkg.quality.checks}
                findings={findings}
                locatable={draft ? new Set() : locatable}
                onJump={jumpTo}
                renderAction={action}
                classes={styles}
              />
            </section>
          ) : null}
          <section className={styles.card} aria-labelledby="approve-title">
            <h2 id="approve-title" className={styles.cardTitle}>
              {r.approveTitle}
            </h2>
            <Decision
              key={pkg.version}
              pkg={pkg}
              busy={review.busy || draft !== null}
              onApprove={review.approve}
              onReject={review.reject}
              onRegenerate={review.regenerate}
            />
            <Delivery pkg={pkg} />
          </section>
          {pkg.status === 'approved' ? (
            <SmsApproval pkg={pkg} />
          ) : (
            <ParentPreview packageId={pkg.id} />
          )}
        </aside>
      </div>
    </div>
  );
}

export default function PackageReview() {
  const { id = '' } = useParams();
  const { state, retry } = useApi(() => getPackage(id), [id]);
  if (state.status === 'loading') return <LoadingState />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  return <ReviewBody key={state.data.id} initial={state.data} />;
}
