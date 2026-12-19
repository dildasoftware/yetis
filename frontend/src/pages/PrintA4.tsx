import { useCallback, useEffect, useState } from "react";
import { ApiClientError, getContentLinks, getPackage, isAbortError } from "../api/client";
import type {
  ContentLink,
  ContentLinkKind,
  Day,
  Mode,
  Package,
  PackageStatus,
  Question,
} from "../api/types";
import {
  type BadgeVariant,
  getModeDescriptor,
  getPackageStatusDescriptor,
  type StatusDescriptor,
} from "../lib/status";
import { strings } from "../lib/strings";
import "../styles/tokens.css";
import styles from "./PrintA4.module.css";

const MAX_PRINT_CONTENT_LINKS = 2;

const LINK_KIND_PRIORITY: Record<ContentLinkKind, number> = {
  simulation_embed: 0,
  mebi_link: 1,
  eba_link: 2,
  video_embed: 3,
  video_link: 4,
};

const VALID_DAYS: ReadonlySet<string> = new Set(["MON", "TUE", "WED", "THU", "FRI"]);

export interface PrintA4Props {
  pid?: string;
  packageId?: string;
}

type PrintViewState =
  | { kind: "loading" }
  | { kind: "not_found" }
  | { kind: "error"; message: string }
  | { kind: "ready"; pkg: Package; links: ContentLink[] };

function extractPidFromPath(pathname: string): string | null {
  const match = /^\/print\/([^/]+)\/?$/.exec(pathname);
  const rawPid = match?.[1];
  if (!rawPid) {
    return null;
  }
  try {
    return decodeURIComponent(rawPid);
  } catch {
    return rawPid;
  }
}

function formatSlotSummary(slotId: string): string {
  const parts = slotId.split("-");
  const dayCode = parts[0];
  const periodPart = parts[1];
  if (dayCode && VALID_DAYS.has(dayCode) && periodPart && /^\d+$/.test(periodPart)) {
    const dayLabel = strings.days[dayCode as Day];
    return `${dayLabel} · ${periodPart}${strings.print.periodSuffix}`;
  }
  return slotId;
}

function selectPrintableLinks(pkg: Package, links: ContentLink[]): ContentLink[] {
  const allowedIds = new Set(pkg.content_link_ids);
  const verified = links.filter((link) => {
    const isVerified = Boolean(link.verified_by && link.verified_on);
    const matchesPackage = allowedIds.size === 0 || allowedIds.has(link.id);
    return isVerified && matchesPackage;
  });
  return [...verified]
    .sort((a, b) => LINK_KIND_PRIORITY[a.kind] - LINK_KIND_PRIORITY[b.kind])
    .slice(0, MAX_PRINT_CONTENT_LINKS);
}

function getLinkPrintNote(kind: ContentLinkKind): string | null {
  if (kind === "simulation_embed") {
    return strings.contentLinks.simulationPrintNote;
  }
  if (kind === "mebi_link") {
    return strings.contentLinks.mebiOfflineNote;
  }
  if (kind === "video_embed" || kind === "video_link") {
    return strings.contentLinks.videoPrintNote;
  }
  return null;
}

function useResolvedPid(explicitPid?: string): string | null {
  const [pathPid, setPathPid] = useState<string | null>(() =>
    typeof window === "undefined" ? null : extractPidFromPath(window.location.pathname),
  );

  useEffect(() => {
    if (explicitPid !== undefined || typeof window === "undefined") {
      return;
    }
    const syncPid = () => setPathPid(extractPidFromPath(window.location.pathname));
    window.addEventListener("popstate", syncPid);
    return () => window.removeEventListener("popstate", syncPid);
  }, [explicitPid]);

  return explicitPid ?? pathPid;
}

async function loadOptionalContentLinks(
  pkg: Package,
  signal: AbortSignal,
): Promise<ContentLink[]> {
  if (pkg.status !== "approved" || !pkg.match.outcome_id) {
    return [];
  }
  try {
    const rawLinks = await getContentLinks(pkg.match.outcome_id, signal);
    return selectPrintableLinks(pkg, rawLinks);
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    // Optional catalog endpoint returns 404 when FEATURE_CONTENT_LINKS is disabled.
    return [];
  }
}

function usePrintPackage(pid: string | null) {
  const [state, setState] = useState<PrintViewState>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  useEffect(() => {
    if (!pid) {
      setState({ kind: "not_found" });
      return;
    }
    const controller = new AbortController();
    setState({ kind: "loading" });

    (async () => {
      try {
        const pkg = await getPackage(pid, controller.signal);
        const links = await loadOptionalContentLinks(pkg, controller.signal);
        if (controller.signal.aborted) return;
        setState({ kind: "ready", pkg, links });
      } catch (error) {
        if (controller.signal.aborted || isAbortError(error)) {
          return;
        }
        if (error instanceof ApiClientError && (error.code === "NOT_FOUND" || error.status === 404)) {
          setState({ kind: "not_found" });
          return;
        }
        const message = error instanceof Error && error.message ? error.message : strings.print.errorFallback;
        setState({ kind: "error", message });
      }
    })();

    return () => controller.abort();
  }, [pid, attempt]);

  return { state, retry };
}

const BADGE_CLASS_BY_VARIANT: Record<BadgeVariant, string | undefined> = {
  dashed: styles.badgeDashed,
  half: styles.badgeHalf,
  filled: styles.badgeFilled,
  thick: styles.badgeThick,
  striped: styles.badgeStriped,
};

function StatusBadge({ descriptor }: { descriptor: StatusDescriptor }) {
  const variantClass = BADGE_CLASS_BY_VARIANT[descriptor.variant] ?? "";
  return (
    <span className={`${styles.badge ?? ""} ${variantClass}`.trim()}>
      <span className={styles.badgeSymbol} aria-hidden="true">
        {descriptor.symbol}
      </span>
      <span>{descriptor.label}</span>
    </span>
  );
}

function BrandMark() {
  return (
    <svg
      className={styles.brandMark}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="4" y="16" width="24" height="12" rx="2" fill="var(--marker, #F5C518)" />
      <rect
        x="4"
        y="4"
        width="24"
        height="24"
        rx="3"
        fill="none"
        stroke="var(--ink, #1F2328)"
        strokeWidth="2.2"
        strokeDasharray="4 3"
      />
    </svg>
  );
}

function PrintToolbar({ mode, onPrint }: { mode: Mode | null; onPrint: () => void }) {
  const approvedDescriptor = getPackageStatusDescriptor("approved");
  const modeDescriptor = mode ? getModeDescriptor(mode) : null;

  return (
    <header className={styles.noPrint} aria-label={strings.print.toolbarLabel}>
      <div className={styles.toolbar}>
        <div className={styles.toolbarGroup}>
          <a href="/" className={styles.secondaryLink}>
            {strings.print.backLink}
          </a>
          <StatusBadge descriptor={approvedDescriptor} />
          {modeDescriptor ? <StatusBadge descriptor={modeDescriptor} /> : null}
        </div>
        <button type="button" className={styles.primaryButton} onClick={onPrint}>
          {strings.print.printButton}
        </button>
      </div>
      <p className={styles.toolbarHint}>{strings.print.toolbarHint}</p>
    </header>
  );
}

function FeedbackCard({
  role,
  title,
  body,
  onRetry,
}: {
  role: "status" | "alert";
  title: string;
  body?: string;
  onRetry?: () => void;
}) {
  return (
    <main className={styles.pageShell}>
      <section
        className={styles.stateCard}
        role={role}
        aria-live={role === "alert" ? "assertive" : "polite"}
      >
        <h1 className={styles.stateTitle}>{title}</h1>
        {body ? <p className={styles.stateBody}>{body}</p> : null}
        <div className={styles.stateActions}>
          {onRetry ? (
            <button type="button" className={styles.primaryButton} onClick={onRetry}>
              {strings.print.retryButton}
            </button>
          ) : null}
          <a href="/" className={styles.secondaryLink}>
            {strings.print.backLink}
          </a>
        </div>
      </section>
    </main>
  );
}

function NotApprovedCard({
  status,
  mode,
}: {
  status: Exclude<PackageStatus, "approved">;
  mode: Mode | null;
}) {
  const statusDescriptor = getPackageStatusDescriptor(status);
  const modeDescriptor = mode ? getModeDescriptor(mode) : null;

  return (
    <main className={styles.pageShell}>
      <section
        className={`${styles.stateCard ?? ""} ${styles.stateCardWarning ?? ""}`.trim()}
        role="alert"
      >
        <div className={styles.stateStatusRow}>
          <span>{strings.print.notApprovedStatusPrefix}</span>
          <StatusBadge descriptor={statusDescriptor} />
          {modeDescriptor ? <StatusBadge descriptor={modeDescriptor} /> : null}
        </div>
        <h1 className={styles.stateTitle}>{strings.print.notApprovedTitle}</h1>
        <p className={styles.stateBody}>{strings.print.notApprovedBody}</p>
        <p className={styles.stateBody}>{strings.print.notApprovedReason[status]}</p>
        <div className={styles.stateActions}>
          <a href="/" className={styles.secondaryLink}>
            {strings.print.backLink}
          </a>
        </div>
      </section>
    </main>
  );
}

function WorksheetHeader({ pkg }: { pkg: Package }) {
  const subjectName = strings.subjects[pkg.subject];
  const outcomeText = pkg.match.outcome_id ?? strings.print.outcomeUnmatched;

  return (
    <>
      <div className={styles.sheetHeader}>
        <div className={styles.brandRow}>
          <BrandMark />
          <div>
            <h1 className={styles.sheetTitle}>
              {strings.app.name} — {strings.print.worksheetTitle}
            </h1>
            <p className={styles.sheetSubtitle}>
              {subjectName} · {pkg.grade}{strings.print.gradeSuffix} · {formatSlotSummary(pkg.slot_id)}
            </p>
          </div>
        </div>
        <div className={styles.metaBlock}>
          <div className={styles.metaRow}>
            <span><strong>{strings.print.dateLabel}</strong> {pkg.date}</span>
            <span><strong>{strings.print.outcomeLabel}</strong> {outcomeText}</span>
          </div>
          {pkg.match.is_estimated ? (
            <div className={styles.metaRow}>
              <span className={styles.metaTag}><span aria-hidden="true">◈</span> {strings.print.estimatedTopicBadge}</span>
            </div>
          ) : null}
        </div>
      </div>
      <div className={styles.studentLineRow}>
        <span>{strings.print.studentNameField}</span>
        <span className={styles.writeInLine} aria-hidden="true" />
        <span>{strings.print.packageCodeLabel} {pkg.id}</span>
      </div>
    </>
  );
}

function WorksheetQuestions({ questions }: { questions: Question[] }) {
  return (
    <section className={styles.sectionBlock} aria-labelledby="print-questions-heading">
      <h2 id="print-questions-heading" className={styles.sectionHeading}>
        {strings.print.questionsHeading}
      </h2>
      <ol className={styles.questionList}>
        {questions.map((question, qIndex) => (
          <li key={question.id} className={styles.questionBlock}>
            <p className={styles.questionStem}>
              {qIndex + 1}. {question.text}
            </p>
            <ul className={styles.choicesGrid}>
              {question.choices.map((choice, cIndex) => {
                const letter = strings.print.choiceLetters[cIndex] ?? String(cIndex + 1);
                return (
                  <li key={`${question.id}-${letter}`} className={styles.choiceItem}>
                    <span className={styles.choiceBox} aria-hidden="true" />
                    <span className={styles.choiceLetter}>{letter})</span>
                    <span>{choice}</span>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

function LearnMoreItemRow({ link }: { link: ContentLink }) {
  const note = getLinkPrintNote(link.kind);
  return (
    <li className={styles.learnMoreItem}>
      <div className={styles.learnMoreTop}>
        <span className={styles.learnMoreKind}>{strings.contentLinks.kind[link.kind]}</span>
        <span className={styles.learnMoreTitle}>{link.title}</span>
        {link.requires_login ? (
          <span className={styles.requirementTag}>
            <span aria-hidden="true">●</span> {strings.contentLinks.requiresLogin}
          </span>
        ) : null}
        {link.needs_internet ? (
          <span className={styles.requirementTag}>
            <span aria-hidden="true">◈</span> {strings.contentLinks.needsInternet}
          </span>
        ) : null}
      </div>
      {note ? <p className={styles.learnMoreNote}>{note}</p> : null}
      <p className={styles.learnMoreMeta}>
        {strings.contentLinks.providerPrefix} {link.provider} · {strings.contentLinks.urlPrefix} {link.url}
      </p>
      {link.attribution ? (
        <p className={styles.learnMoreMeta}>
          {strings.contentLinks.attributionPrefix} {link.attribution}
        </p>
      ) : null}
    </li>
  );
}

function LearnMorePrintSection({ links }: { links: ContentLink[] }) {
  if (links.length === 0) {
    return null;
  }
  return (
    <section className={styles.sectionBlock} aria-labelledby="print-learn-more-heading">
      <h2 id="print-learn-more-heading" className={styles.sectionHeading}>
        {strings.contentLinks.sectionTitle}
      </h2>
      <ul className={styles.learnMoreList}>
        {links.map((link) => (
          <LearnMoreItemRow key={link.id} link={link} />
        ))}
      </ul>
    </section>
  );
}

function WorksheetPageOne({ pkg, links }: { pkg: Package; links: ContentLink[] }) {
  return (
    <article className={styles.sheetPageOne}>
      <WorksheetHeader pkg={pkg} />
      <section className={styles.sectionBlock} aria-labelledby="print-summary-heading">
        <h2 id="print-summary-heading" className={styles.sectionHeading}>
          {strings.print.summaryHeading}
        </h2>
        <div className={styles.summaryBox}>
          <p className={styles.summaryText}>{pkg.summary}</p>
        </div>
      </section>
      <WorksheetQuestions questions={pkg.questions} />
      <LearnMorePrintSection links={links} />
      <footer className={styles.sheetFooter}>{strings.print.pageOneFooter}</footer>
    </article>
  );
}

function AnswerKeyItem({ question, index }: { question: Question; index: number }) {
  const answerLetter =
    strings.print.choiceLetters[question.answer_index] ??
    String(question.answer_index + 1);
  const answerText = question.choices[question.answer_index] ?? "";

  return (
    <li className={styles.answerItem}>
      <p className={styles.questionStem}>
        {strings.print.questionLabel} {index + 1}: {question.text}
      </p>
      <div className={styles.answerRow}>
        <span aria-hidden="true">✓</span>
        <span>
          {strings.print.correctAnswerPrefix} {answerLetter}) {answerText}
        </span>
      </div>
      <p className={styles.hintRow}>
        <strong>{strings.print.hintPrefix}</strong> {question.hint}
      </p>
      <div className={styles.stepsBlock}>
        <p className={styles.stepsLabel}>{strings.print.stepsHeading}</p>
        <ol className={styles.stepsList}>
          {question.steps.map((step, stepIndex) => (
            <li key={`${question.id}-step-${stepIndex}`}>{step}</li>
          ))}
        </ol>
      </div>
    </li>
  );
}

function AnswerKeyPageTwo({ pkg }: { pkg: Package }) {
  const subjectName = strings.subjects[pkg.subject];
  const outcomeText = pkg.match.outcome_id ?? strings.print.outcomeUnmatched;

  return (
    <article className={styles.answerKeySheet} aria-labelledby="print-answer-key-heading">
      <div className={styles.sheetHeader}>
        <div>
          <h2 id="print-answer-key-heading" className={styles.sheetTitle}>
            {strings.print.answerKeyTitle}
          </h2>
          <p className={styles.sheetSubtitle}>
            {subjectName} · {pkg.grade}
            {strings.print.gradeSuffix} · {pkg.date} · {strings.print.outcomeLabel}{" "}
            {outcomeText}
          </p>
        </div>
        <div className={styles.metaBlock}>
          <span>
            <strong>{strings.print.packageCodeLabel}</strong> {pkg.id}
          </span>
        </div>
      </div>
      <p className={styles.answerNotice}>{strings.print.answerKeySubtitle}</p>
      <ol className={styles.answerList}>
        {pkg.questions.map((question, index) => (
          <AnswerKeyItem key={question.id} question={question} index={index} />
        ))}
      </ol>
      <footer className={styles.sheetFooter}>{strings.print.pageTwoFooter}</footer>
    </article>
  );
}

export function PrintA4({ pid, packageId }: PrintA4Props) {
  const resolvedPid = useResolvedPid(pid ?? packageId);
  const { state, retry } = usePrintPackage(resolvedPid);
  const handlePrint = useCallback(() => {
    if (typeof window !== "undefined") {
      window.print();
    }
  }, []);

  if (state.kind === "loading") {
    return <FeedbackCard role="status" title={strings.print.loadingTitle} />;
  }
  if (state.kind === "not_found") {
    return <FeedbackCard role="alert" title={strings.print.notFoundTitle} body={strings.print.notFoundBody} />;
  }
  if (state.kind === "error") {
    return <FeedbackCard role="alert" title={strings.print.errorTitle} body={state.message} onRetry={retry} />;
  }
  if (state.pkg.status !== "approved") {
    return <NotApprovedCard status={state.pkg.status} mode={state.pkg.quality?.mode ?? null} />;
  }

  return (
    <main className={styles.pageShell}>
      <PrintToolbar mode={state.pkg.quality?.mode ?? null} onPrint={handlePrint} />
      <WorksheetPageOne pkg={state.pkg} links={state.links} />
      <AnswerKeyPageTwo pkg={state.pkg} />
    </main>
  );
}

export default PrintA4;
