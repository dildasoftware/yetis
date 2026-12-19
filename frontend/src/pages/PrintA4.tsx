import { useParams, useNavigate } from 'react-router-dom';
import { getContentLinks, getPackage } from '../api/client';
import type { ContentLink, Package } from '../api/types';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
import '../styles/print.css';
import styles from './PrintA4.module.css';

const p = strings.pages.printA4;
const LETTERS = ['A', 'B', 'C', 'D'];

const DATE = new Intl.DateTimeFormat('tr-TR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const formatDate = (iso: string) => DATE.format(new Date(`${iso}T12:00:00Z`));

/** Pakete bağlı katalog kayıtları; yoksa boş liste. Kâğıtta yalnız ad yazılır, iframe yok. */
async function loadPrint(packageId: string) {
  const pkg = await getPackage(packageId);
  const outcome = pkg.match.outcome_id;
  const links =
    pkg.status === 'approved' && outcome ? await getContentLinks(outcome).catch(() => []) : [];
  return { pkg, links };
}

function Toolbar() {
  const navigate = useNavigate();
  return (
    <div className={`${styles.toolbar} no-print`}>
      <button type="button" className={styles.primary} onClick={() => window.print()}>
        {p.print}
      </button>
      <button type="button" className={styles.secondary} onClick={() => navigate(-1)}>
        {p.back}
      </button>
      <p className={styles.note}>{p.screenNote}</p>
    </div>
  );
}

function FirstPage({ pkg, links }: { pkg: Package; links: ContentLink[] }) {
  return (
    <section className={styles.sheet}>
      <header className={styles.head}>
        <p className={styles.kicker}>{p.kicker}</p>
        <h2 className={styles.title}>
          {p.header(strings.subjects[pkg.subject], formatDate(pkg.date))}
        </h2>
        {pkg.match.outcome_id ? (
          <p className={styles.meta}>{p.outcome(pkg.match.outcome_id)}</p>
        ) : null}
        <p className={styles.nameLine}>{p.nameLine}</p>
      </header>
      <h2 className={styles.section}>{p.summaryTitle}</h2>
      <p className={styles.summary}>{pkg.summary}</p>
      <h2 className={styles.section}>{p.questionsTitle}</h2>
      <ol className={styles.questions}>
        {pkg.questions.map((question) => (
          <li key={question.id} className={styles.question}>
            <p className={styles.questionText}>{question.text}</p>
            <ol className={styles.choices}>
              {question.choices.map((choice, index) => (
                <li key={index}>
                  <span className={styles.box} aria-hidden="true" />
                  {LETTERS[index]}) {choice}
                </li>
              ))}
            </ol>
            <p className={styles.hint}>
              <strong>{p.hint}:</strong> {question.hint}
            </p>
          </li>
        ))}
      </ol>
      {links.length > 0 ? (
        <>
          <h2 className={styles.section}>{p.moreTitle}</h2>
          <ul className={styles.links}>
            {links.slice(0, 2).map((link) => (
              <li key={link.id}>
                {link.provider} · {link.title}
                {link.needs_internet && ' (' + p.needsInternet + ')'}
                {link.kind === 'simulation_embed' && link.attribution && (
                  <small> · {link.attribution}</small>
                )}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

function AnswerPage({ pkg }: { pkg: Package }) {
  return (
    <section className={`${styles.sheet} ${styles.answers}`}>
      <h2 className={styles.title}>{p.answersTitle}</h2>
      <p className={styles.meta}>{p.answersNote}</p>
      <ol className={styles.questions}>
        {pkg.questions.map((question) => (
          <li key={question.id} className={styles.question}>
            <p className={styles.questionText}>{question.text}</p>
            <p className={styles.answer}>
              {p.answer(LETTERS[question.answer_index], question.choices[question.answer_index])}
            </p>
            <ol className={styles.steps}>
              {question.steps.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      <p className={styles.footer}>{p.footer}</p>
    </section>
  );
}

/** Yazdırma sayfası uygulama kabuğunun dışında çizilir (üst çubuk kâğıda çıkmasın). */
export default function PrintA4() {
  const { pid = '' } = useParams();
  const { state, retry } = useApi(() => loadPrint(pid), [pid]);
  return (
    <main id="main" className={styles.page}>
      <h1 className="visually-hidden">{p.title}</h1>
      {state.status === 'loading' ? <LoadingState /> : null}
      {state.status === 'error' ? <ErrorState error={state.error} onRetry={retry} /> : null}
      {state.status === 'ready' && state.data.pkg.status !== 'approved' ? (
        <EmptyState title={p.notApproved}>{p.notApprovedHint}</EmptyState>
      ) : null}
      {state.status === 'ready' && state.data.pkg.status === 'approved' ? (
        <>
          <Toolbar />
          <FirstPage pkg={state.data.pkg} links={state.data.links} />
          <AnswerPage pkg={state.data.pkg} />
        </>
      ) : null}
    </main>
  );
}
