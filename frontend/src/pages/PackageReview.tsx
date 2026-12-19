import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ApiError,
  approvePackage,
  getPackage,
  getParentMessage,
  rejectPackage,
  updatePackage,
} from '../api/client';
import type { Package, Question } from '../api/types';
import { CheckList } from '../components/CheckList';
import { HighlightedText } from '../components/HighlightedText';
import { QuestionEditor } from '../components/QuestionEditor';
import { ErrorState, LoadingState } from '../components/StateViews';
import { SmsApproval } from '../components/SmsApproval';
import { StatusBadge } from '../components/StatusBadge';
import { useApi } from '../hooks/useApi';
import { DEMO_STUDENT_ID } from '../lib/demo';
import {
  findRanges,
  firstAnchors,
  listFindings,
  suggestAnswer,
  type FindingRef,
} from '../lib/findings';
import { strings } from '../lib/strings';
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

function ReviewHeader({ pkg }: { pkg: Package }) {
  const verdict = pkg.quality?.verdict;
  return (
    <header className={styles.header}>
      <Link to="/teacher" className={styles.back}>
        ← {r.backToToday}
      </Link>
      <h1 className={styles.title}>{r.title}</h1>
      <div className={styles.seal}>
        <span className="visually-hidden">{r.verdictLabel}</span>
        {verdict ? <StatusBadge kind={verdict} /> : null}
        <span className={styles.pill}>{strings.status.packageStatus[pkg.status]}</span>
        <span className={styles.pill}>{r.version(pkg.version)}</span>
        {pkg.quality ? (
          <span className={styles.muted}>{r.checkedMode[pkg.quality.mode]}</span>
        ) : null}
      </div>
    </header>
  );
}

function OutcomeCard({ pkg }: { pkg: Package }) {
  const { match } = pkg;
  return (
    <section className={styles.card} aria-labelledby="outcome-title">
      <h2 id="outcome-title" className={styles.cardTitle}>
        {r.outcomeTitle}
      </h2>
      <p className={styles.outcome}>
        <span className={styles.code}>{match.outcome_id ?? r.outcomeNone}</span>
        {match.is_estimated ? <span className={styles.estimated}>{r.estimated}</span> : null}
      </p>
      {match.evidence_quote ? (
        <p className={styles.quote}>
          <span className={styles.muted}>{r.evidenceLabel}: </span>
          <mark className={styles.quoteMark}>“{match.evidence_quote}”</mark>
        </p>
      ) : null}
    </section>
  );
}

interface ViewProps {
  pkg: Package;
  findings: FindingRef[];
  anchors: Map<string, Set<string>>;
}

function QuestionView({ pkg, findings, anchors, index }: ViewProps & { index: number }) {
  const question = pkg.questions[index];
  const text = (id: string, value: string) => (
    <HighlightedText text={value} findings={findings} anchors={anchors.get(id) ?? new Set()} />
  );
  return (
    <li className={styles.question}>
      <h3 className={styles.questionTitle}>
        {r.questionTitle(index + 1)}: {text(`q${index}`, question.text)}
      </h3>
      <ol className={styles.choiceList}>
        {question.choices.map((choice, c) => (
          <li key={c} data-key={c === question.answer_index ? 'true' : undefined}>
            <span className={styles.letter} aria-hidden="true">
              {LETTERS[c]}
            </span>
            <span>{text(`q${index}c${c}`, choice)}</span>
            {c === question.answer_index ? (
              <span className={styles.keyTag}>✓ {r.answerKey}</span>
            ) : null}
          </li>
        ))}
      </ol>
      <p className={styles.small}>
        <strong>{r.hintLabel}:</strong> {question.hint}
      </p>
      <details className={styles.small}>
        <summary>{r.stepsLabel}</summary>
        <ol>
          {question.steps.map((step, s) => (
            <li key={s}>{step}</li>
          ))}
        </ol>
      </details>
    </li>
  );
}

function PackageView({ pkg, findings, anchors }: ViewProps) {
  return (
    <>
      <h2 className={styles.cardTitle}>{r.summaryTitle}</h2>
      <p className={styles.summary}>
        <HighlightedText
          text={pkg.summary}
          findings={findings}
          anchors={anchors.get('summary') ?? new Set()}
        />
      </p>
      <h2 className={styles.cardTitle}>{r.questionsTitle}</h2>
      <ol className={styles.questions}>
        {pkg.questions.map((question, index) => (
          <QuestionView
            key={question.id}
            index={index}
            pkg={pkg}
            findings={findings}
            anchors={anchors}
          />
        ))}
      </ol>
    </>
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
}

function Decision({ pkg, busy, onApprove, onReject }: DecisionProps) {
  const [ack, setAck] = useState(false);
  const [reason, setReason] = useState('');
  const verdict = pkg.quality?.verdict;
  if (pkg.status === 'approved') return <p className={styles.done}>✓ {r.approved}</p>;
  if (pkg.status === 'rejected') return <p className={styles.muted}>{r.rejected}</p>;
  return (
    <div className={styles.decision}>
      {verdict === 'REJECT' ? <p className={styles.blocked}>{r.approveBlocked}</p> : null}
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
      {links.map(([to, label]) =>
        ready ? (
          <Link key={to} to={to} className={styles.secondary}>
            {label}
          </Link>
        ) : (
          <span key={to} className={styles.disabledLink} aria-disabled="true">
            {label}
          </span>
        ),
      )}
      {ready ? null : <p className={styles.muted}>{r.deliveryLocked}</p>}
    </div>
  );
}

function ParentPreview({ packageId }: { packageId: string }) {
  const { state } = useApi(() => getParentMessage(packageId, DEMO_STUDENT_ID), [packageId]);
  if (state.status !== 'ready') return null;
  return (
    <section className={styles.card} aria-labelledby="parent-title">
      <h2 id="parent-title" className={styles.cardTitle}>
        {r.parentTitle}
      </h2>
      <p className={styles.sms}>{state.data.text}</p>
      <p className={styles.muted}>{r.parentChars(state.data.char_count)}</p>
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
      <ReviewHeader pkg={pkg} />
      {review.error ? <ErrorState error={review.error} /> : null}
      <div className={styles.layout}>
        <div className={styles.main}>
          <OutcomeCard pkg={pkg} />
          <section className={`${styles.card} ${styles.content}`} aria-label={r.summaryTitle}>
            {editable && !draft ? (
              <button
                type="button"
                className={styles.editButton}
                onClick={() => review.startEdit()}
              >
                {r.edit}
              </button>
            ) : null}
            {draft ? (
              <PackageEditor
                draft={draft}
                select={review.select}
                busy={review.busy}
                onChange={review.setDraft}
                onSave={() => void review.save(draft)}
                onCancel={review.cancelEdit}
              />
            ) : (
              <PackageView pkg={pkg} findings={findings} anchors={anchors} />
            )}
          </section>
        </div>
        <aside className={styles.side}>
          {pkg.quality ? (
            <section className={styles.card} aria-labelledby="checks-title">
              <h2 id="checks-title" className={styles.cardTitle}>
                {r.checksTitle}
              </h2>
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
              pkg={pkg}
              busy={review.busy}
              onApprove={review.approve}
              onReject={review.reject}
            />
          </section>
          <section className={styles.card} aria-labelledby="delivery-title">
            <h2 id="delivery-title" className={styles.cardTitle}>
              {r.deliveryTitle}
            </h2>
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
