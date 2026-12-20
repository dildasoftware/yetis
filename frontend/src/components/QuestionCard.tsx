import { useId, useState } from 'react';
import { ApiError } from '../api/client';
import type { ProgressResponse, Question } from '../api/types';
import { strings } from '../lib/strings';
import { ReadAloudButton } from './ReadAloudButton';
import { ErrorState } from './StateViews';
import styles from './QuestionCard.module.css';

const s = strings.pages.studentPackage;
const LETTERS = ['A', 'B', 'C', 'D'];

interface QuestionCardProps {
  question: Question;
  number: number;
  total: number;
  last?: boolean;
  initialHint?: string | null;
  listen?: boolean;
  /** Seçimi sunucuya gönderir; doğru/yanlış kararını sunucu verir, istemci vermez. */
  onAnswer: (choiceIndex: number) => Promise<ProgressResponse>;
  onNext: () => void;
}

type OptionState = 'idle' | 'wrong' | 'correct';

function Option(props: {
  index: number;
  label: string;
  state: OptionState;
  disabled: boolean;
  onPick: () => void;
}) {
  const { index, label, state, disabled, onPick } = props;
  const mark = state === 'correct' ? '✓' : state === 'wrong' ? '×' : LETTERS[index];
  const tag = state === 'correct' ? s.correct : state === 'wrong' ? s.yourAnswer : null;
  return (
    <li>
      <button
        type="button"
        className={styles.option}
        data-state={state}
        data-index={index}
        disabled={disabled}
        aria-pressed={state !== 'idle'}
        onClick={onPick}
      >
        <span className={styles.mark} aria-hidden="true">
          {mark}
        </span>
        <span className={styles.label}>{label}</span>
        {tag ? <span className={styles.tag}>{tag}</span> : null}
      </button>
    </li>
  );
}

function Feeling() {
  const [feeling, setFeeling] = useState<number | null>(null);
  const titleId = useId();
  // Yalnız arayüzde tutulur: sözleşmede alanı yok, sunucuya gönderilmez.
  return (
    <div className={styles.feeling} role="group" aria-labelledby={titleId}>
      <p id={titleId} className={styles.feelingTitle}>
        {s.feelingTitle}
      </p>
      <div className={styles.feelingButtons}>
        {s.feelings.map((label, index) => (
          <button
            key={label}
            type="button"
            className={styles.chip}
            aria-pressed={feeling === index}
            onClick={() => setFeeling(index)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Tek soru: seç → yanıta göre ipucu, adımlar ya da tebrik; sonra sonraki soru. */
export function QuestionCard({
  question,
  number,
  total,
  last = number === total,
  initialHint = null,
  listen = false,
  onAnswer,
  onNext,
}: QuestionCardProps) {
  const [wrong, setWrong] = useState<number[]>([]);
  const [correct, setCorrect] = useState<number | null>(null);
  const [hint, setHint] = useState<string | null>(initialHint);
  const [steps, setSteps] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const solved = correct !== null || steps !== null;
  const headingId = useId();

  async function pick(index: number) {
    setBusy(true);
    setError(null);
    try {
      const result = await onAnswer(index);
      if (result.correct) setCorrect(index);
      else setWrong((list) => [...list, index]);
      if (result.hint) setHint(result.hint);
      if (result.steps) setSteps(result.steps);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught : new ApiError('UNKNOWN', String(caught)));
    } finally {
      setBusy(false);
    }
  }

  const stateOf = (index: number): OptionState =>
    index === correct ? 'correct' : wrong.includes(index) ? 'wrong' : 'idle';

  return (
    <section className={styles.card} aria-labelledby={headingId}>
      <p className={styles.count}>{s.questionOf(number, total)}</p>
      <h2 id={headingId} className={styles.question}>
        {question.text}
      </h2>
      {listen && (
        <ReadAloudButton
          className={styles.secondary}
          text={[
            question.text,
            ...question.choices.map((choice, i) => LETTERS[i] + '. ' + choice),
            ...(hint && !solved ? [s.hintTitle, hint] : []),
          ].join(' ')}
        />
      )}
      <ul className={styles.options} aria-label={s.choicesLabel}>
        {question.choices.map((label, index) => (
          <Option
            key={label}
            index={index}
            label={label}
            state={stateOf(index)}
            disabled={busy || solved || wrong.includes(index)}
            onPick={() => void pick(index)}
          />
        ))}
      </ul>
      <div aria-live="polite" className={styles.feedback}>
        {busy ? <p className={styles.muted}>{s.checking}</p> : null}
        {correct !== null ? <p className={styles.praise}>{s.praise}</p> : null}
        {hint && !solved ? (
          <div className={styles.hint}>
            <p className={styles.boxTitle}>{s.hintTitle}</p>
            <p>{hint}</p>
            {wrong.length > 0 ? <p className={styles.muted}>{s.tryAgain}</p> : null}
          </div>
        ) : null}
        {steps ? (
          <div className={styles.steps}>
            <p className={styles.boxTitle}>{s.stepsTitle}</p>
            <ol>
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>
      {error ? <ErrorState error={error} /> : null}
      {!solved && !hint ? (
        <button type="button" className={styles.secondary} onClick={() => setHint(question.hint)}>
          {s.askHint}
        </button>
      ) : null}
      {solved ? (
        <>
          <Feeling />
          <button type="button" className={styles.primary} onClick={onNext}>
            {last ? s.finish : s.nextQuestion}
          </button>
        </>
      ) : null}
    </section>
  );
}
