import approved from '@contracts/package_approved.json';
import cards from '@contracts/student_packages_S6A-01.json';
import { describe, expect, it } from 'vitest';
import type { Package, StudentPackageCard } from '../api/types';
import { applyOfflineAnswer, offlineEnabled, saveLesson } from './offlineQueue';

function fixture() {
  const pkg = structuredClone(approved) as Package;
  const card = { ...cards[0], state: 'not_started', solved_question_ids: [] } as StudentPackageCard;
  const lesson = { student: 'S6A-01', pkg, card, wrong: {} };
  function choose(index: number, choice: number) {
    return applyOfflineAnswer(lesson, {
      student_id: lesson.student,
      package_id: pkg.id,
      question_id: pkg.questions[index].id,
      choice_index: choice,
      channel: 'school_device',
    });
  }
  return { lesson, pkg, card, choose };
}
describe('downloaded student lesson', () => {
  it('gives a hint then guided steps and counts a solved question once', () => {
    const { choose, pkg, card } = fixture();
    const question = pkg.questions[0];
    const wrong = (question.answer_index + 1) % question.choices.length;
    expect(choose(0, wrong)).toEqual({
      correct: false,
      hint: question.hint,
      steps: null,
      state: 'in_progress',
    });
    expect(choose(0, wrong)).toEqual({
      correct: false,
      hint: null,
      steps: question.steps,
      state: 'stuck',
    });
    expect(choose(0, question.answer_index).state).toBe('stuck');
    expect(card.solved_question_ids).toEqual([question.id]);
  });
  it('marks the package done only after all distinct questions are solved', () => {
    const { choose, pkg, card } = fixture();
    for (const [i, q] of pkg.questions.entries())
      expect(choose(i, q.answer_index).correct).toBe(true);
    expect(card.state).toBe('done');
    expect(card.solved_question_ids).toEqual(pkg.questions.map((q) => q.id));
  });
  it('leaves storage untouched when disabled or when the package is unapproved', async () => {
    const { lesson, pkg, card } = fixture();
    expect(offlineEnabled()).toBe(false);
    expect(await saveLesson(lesson.student, pkg, card)).toBe(false);
    expect(await saveLesson(lesson.student, { ...pkg, status: 'review' }, card)).toBe(false);
  });
});
