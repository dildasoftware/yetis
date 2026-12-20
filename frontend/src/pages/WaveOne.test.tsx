import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { it, expect, vi, afterEach } from 'vitest';
import school from '@contracts/class_6a.json';
import missed from '@contracts/missed_2026-12-14.json';
import board from '@contracts/dashboard_2026-12-15.json';
import pkg from '@contracts/package_approved.json';
import { routes } from '../routes';
import { strings } from '../lib/strings';

const t = strings.pages.teacherToday;
const w = strings.pages.warmup;
const d = strings.pages.dashboard;
const warm = '/teacher/warmup/6A/MATH';
afterEach(() => {
  vi.unstubAllGlobals();
});
function setup(path: string, on = true) {
  const send = vi.fn(async (url: string) => {
    const data: Record<string, unknown> = {
      auth: { role: 'teacher', setup: false },
      health: { mode: 'DEMO', features: { warmup: on, manual_attendance: on, ladder: on } },
      classes: school,
      missed,
      warmup: pkg.questions,
      dashboard: {
        ...board,
        school_catchup: [
          {
            student_id: board.rows[1].student_id,
            package_id: board.rows[1].package_id,
            level: 2,
            reason: 'stuck',
          },
        ],
      },
      attendance: [],
    };
    return Response.json(data[url.split('/')[3].split('?')[0]]);
  });
  vi.stubGlobal('fetch', send);
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />);
  return send;
}

it('keeps the menu and attendance controls hidden when disabled', async () => {
  setup('/teacher', false);
  await screen.findByText(strings.mode.demo);
  await screen.findByRole('heading', { name: t.allLessonsTitle });
  expect(screen.queryByText(t.markAttendance)).toBeNull();
  expect(screen.queryByText(strings.nav.warmup)).toBeNull();
});
it('does not request a disabled warmup even on direct navigation', async () => {
  const send = setup(warm, false);
  await screen.findByText(strings.mode.demo);
  expect(send.mock.calls.some(([url]) => url.includes('/warmup?'))).toBe(false);
});
it('hides each key until requested and resets on keyboard navigation', async () => {
  const user = userEvent.setup();
  setup(warm);
  const show = await screen.findByText(w.showAnswer);
  expect(screen.queryByText(/Doğru cevap/)).toBeNull();
  await user.click(show);
  expect(screen.getByRole('status')).toHaveTextContent(
    pkg.questions[0].choices[pkg.questions[0].answer_index],
  );
  await user.keyboard('{ArrowRight}');
  expect(screen.getByText(pkg.questions[1].text)).toBeVisible();
  await user.keyboard('{ArrowLeft}');
  expect(screen.queryByText(/Doğru cevap/)).toBeNull();
  expect(screen.getByText(w.showAnswer)).toBeVisible();
});
it('joins the catch-up reason to the question in the package row', async () => {
  setup('/teacher/dashboard');
  const section = (await screen.findByRole('heading', { name: d.schoolCatchup })).closest(
    'section',
  )!;
  expect(section).toHaveTextContent(d.reasons.stuck);
  expect(section).toHaveTextContent(board.rows[1].stuck_on_text[0]);
});
it('submits only new absences and keeps the unsaved lesson note', async () => {
  const user = userEvent.setup();
  const send = setup('/teacher');
  const attendance = await screen.findByText(t.markAttendance);
  expect(attendance).toHaveAttribute('aria-expanded', 'false');
  await user.click(attendance);
  const note = screen.getAllByRole('textbox')[0];
  await user.type(note, 'XYZ');
  const lesson = screen.getByText(new RegExp(t.period(2)), { selector: 'summary' });
  const details = lesson.closest('details')!;
  await user.click(lesson);
  const box = within(details)
    .getAllByRole('checkbox')
    .find((x) => !x.hasAttribute('disabled')) as HTMLInputElement;
  await user.click(box);
  await user.click(within(details).getByText(t.record));
  await screen.findByText(t.saved);
  expect(send).toHaveBeenCalledWith(
    '/api/v1/attendance',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        date: missed.date,
        slot_id: 'MON-2-6A',
        absent_student_ids: [box.value],
      }),
    }),
  );
  expect((note as HTMLTextAreaElement).value).toContain('XYZ');
});

it('posts a date range without a reason and reports duplicates', async () => {
  const user = userEvent.setup();
  const send = setup('/teacher');
  await user.click(await screen.findByText(t.markAttendance));
  const open = await screen.findByRole('button', { name: t.enterAbsenceRange });
  const dialog = document.querySelector('dialog')!;
  dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => dialog.removeAttribute('open');
  await user.click(open);
  const fields = within(dialog);
  await user.selectOptions(fields.getByRole('combobox'), school.students[5].id);
  fireEvent.change(fields.getByLabelText(t.start), { target: { value: '2026-11-02' } });
  const end = fields.getByLabelText(t.end);
  fireEvent.change(end, { target: { value: '2026-11-01' } });
  expect(end).toBeInvalid();
  fireEvent.change(end, { target: { value: '2026-12-06' } });
  await user.click(fields.getByText(t.record));
  await screen.findByText(t.unchanged);
  expect(send).toHaveBeenCalledWith(
    '/api/v1/attendance/range',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        student_id: school.students[5].id,
        from_date: '2026-11-02',
        to_date: '2026-12-06',
      }),
    }),
  );
  expect(dialog).not.toHaveAttribute('open');
});
it('ignores catch-up data when ladder is disabled', async () => {
  setup('/teacher/dashboard', false);
  await screen.findByText(d.rowsTitle);
  expect(screen.queryByText(d.schoolCatchup)).toBeNull();
});
