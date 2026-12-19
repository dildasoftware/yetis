import { useEffect, useRef, useState } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { getWarmup } from '../api/client';
import type { Question } from '../api/types';
import { LoadingState, ErrorState, EmptyState } from '../components/StateViews';
import { useApi } from '../hooks/useApi';
import { strings } from '../lib/strings';
import styles from './Warmup.module.css';

const t = strings.pages.warmup;
// The demo lesson follows Monday's approved package.
const NEXT_LESSON = '2026-12-15';

export default function Warmup() {
  const flags = useOutletContext<Record<string, boolean>>();
  const { class: id, subject } = useParams();
  return (
    <>
      <h1>{t.title}</h1>
      {flags?.warmup && id && subject && <Questions key={id + subject} id={id} subject={subject} />}
    </>
  );
}

function Questions({ id, subject }: { id: string; subject: string }) {
  const { state, retry } = useApi(() => getWarmup(id, subject, NEXT_LESSON), [id, subject]);
  if (state.status === 'loading') return <LoadingState label={t.loading} />;
  if (state.status === 'error') return <ErrorState error={state.error} onRetry={retry} />;
  if (!state.data.length) return <EmptyState title={t.empty} />;
  return <Presentation questions={state.data} />;
}

function Presentation({ questions }: { questions: Question[] }) {
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const last = questions.length - 1;
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === ref.current);
    const keys = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(last, i + 1));
    };
    document.addEventListener('fullscreenchange', sync);
    document.addEventListener('keydown', keys);
    return () => {
      document.removeEventListener('keydown', keys);
      document.removeEventListener('fullscreenchange', sync);
    };
  }, [last]);
  async function toggle() {
    setFailed(false);
    try {
      if (full) await document.exitFullscreen();
      else await ref.current?.requestFullscreen();
    } catch {
      setFailed(true);
    }
  }
  return (
    <section ref={ref} className={styles.stage}>
      <header>
        <strong>{t.questionOf(index + 1, questions.length)}</strong>
        <button onClick={toggle}>{full ? t.exitFullScreen : t.fullScreen}</button>
      </header>
      {failed && <p role="alert">{t.fullError}</p>}
      <Slide key={index} question={questions[index]} />
      <footer>
        <button disabled={!index} onClick={() => setIndex(index - 1)}>
          {t.previous}
        </button>
        {index === last ? (
          <Link to="/teacher">{t.finish}</Link>
        ) : (
          <button onClick={() => setIndex(index + 1)}>{t.nextQuestion}</button>
        )}
      </footer>
    </section>
  );
}

function Slide({ question: q }: { question: Question }) {
  const [shown, setShown] = useState(false);
  return (
    <div aria-live="polite">
      <h2>{q.text}</h2>
      <ol type="A">
        {q.choices.map((option, i) => (
          <li key={i} data-correct={shown && i === q.answer_index}>
            {option}
          </li>
        ))}
      </ol>
      {shown ? (
        <p role="status">
          {t.correct} · {q.choices[q.answer_index]}
        </p>
      ) : (
        <button onClick={() => setShown(true)}>{t.showAnswer}</button>
      )}
    </div>
  );
}
