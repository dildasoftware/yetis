import { useId } from 'react';
import type { Question } from '../api/types';
import { strings } from '../lib/strings';

const r = strings.pages.packageReview;
const LETTERS = ['A', 'B', 'C', 'D'];

interface QuestionEditorProps {
  number: number;
  question: Question;
  onChange: (question: Question) => void;
  classes: Record<string, string>;
}

/** Bir sorunun metni, seçenekleri, anahtarı, ipucu ve adımları; şema alanları değişmez. */
export function QuestionEditor({ number, question, onChange, classes }: QuestionEditorProps) {
  const id = useId();
  const set = (patch: Partial<Question>) => onChange({ ...question, ...patch });
  const setChoice = (index: number, value: string) =>
    set({ choices: question.choices.map((choice, i) => (i === index ? value : choice)) });
  return (
    <fieldset className={classes.editor}>
      <legend className={classes.editorTitle}>{r.questionTitle(number)}</legend>
      <label className={classes.field}>
        <span>{r.questionText}</span>
        <textarea rows={2} value={question.text} onChange={(e) => set({ text: e.target.value })} />
      </label>
      <fieldset className={classes.choices}>
        <legend>{r.answerLegend}</legend>
        {question.choices.map((choice, index) => (
          <div key={index} className={classes.choiceRow}>
            <input
              type="radio"
              id={`${id}-key-${index}`}
              name={`${id}-key`}
              checked={question.answer_index === index}
              onChange={() => set({ answer_index: index })}
            />
            <label htmlFor={`${id}-key-${index}`} className={classes.choiceLetter}>
              {LETTERS[index]}
            </label>
            <input
              type="text"
              aria-label={r.choiceLabel(LETTERS[index])}
              value={choice}
              onChange={(e) => setChoice(index, e.target.value)}
            />
          </div>
        ))}
      </fieldset>
      <label className={classes.field}>
        <span>{r.hintLabel}</span>
        <input type="text" value={question.hint} onChange={(e) => set({ hint: e.target.value })} />
      </label>
      <label className={classes.field}>
        <span>{r.stepsLabel}</span>
        <textarea
          rows={3}
          value={question.steps.join('\n')}
          aria-describedby={`${id}-steps`}
          onChange={(e) => set({ steps: e.target.value.split('\n') })}
        />
        <small id={`${id}-steps`}>{r.stepsHelp}</small>
      </label>
    </fieldset>
  );
}
