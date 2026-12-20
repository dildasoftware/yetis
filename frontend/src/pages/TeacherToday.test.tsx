import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import school from '@contracts/class_6a.json';
import missed from '@contracts/missed_2026-12-14.json';
import reviewPackage from '@contracts/package_review_v1.json';
import board from '@contracts/dashboard_2026-12-15.json';
import {
  ApiError,
  deleteNote,
  generatePackage,
  getClass,
  getDashboard,
  getMissed,
  postNote,
} from '../api/client';
import type { ClassResponse, DashboardResponse, MissedResponse, Package } from '../api/types';
import { strings } from '../lib/strings';
import TeacherToday from './TeacherToday';

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  getClass: vi.fn(),
  getDashboard: vi.fn(),
  getMissed: vi.fn(),
  postNote: vi.fn(),
  deleteNote: vi.fn(),
  generatePackage: vi.fn(),
}));

const t = strings.pages.teacherToday;
const fixture = missed as MissedResponse;

function renderToday() {
  const router = createMemoryRouter(
    [
      { path: '/teacher', element: <TeacherToday /> },
      { path: '/teacher/package/:id', element: <h1>review page</h1> },
    ],
    { initialEntries: ['/teacher'] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('TeacherToday', () => {
  beforeEach(() => {
    vi.mocked(getClass).mockResolvedValue(school as ClassResponse);
    vi.mocked(getDashboard)
      .mockReset()
      .mockResolvedValue(board as DashboardResponse);
    vi.mocked(deleteNote).mockReset().mockResolvedValue(undefined);
    vi.mocked(getMissed).mockReset().mockResolvedValue(structuredClone(fixture));
    vi.mocked(postNote)
      .mockReset()
      .mockImplementation(async (note) => ({ ...note, author_id: 'T' }));
    vi.mocked(generatePackage)
      .mockReset()
      .mockResolvedValue(structuredClone(reviewPackage) as Package);
  });

  it('lists the four students who could not come', async () => {
    renderToday();
    const list = await screen.findByRole('list', { name: t.absentLabel });
    expect(within(list).getAllByRole('listitem')).toHaveLength(4);
    expect(within(list).getByText('Elif D.')).toBeInTheDocument();
    expect(within(list).getByText(strings.status.progress.guidance)).toBeInTheDocument();
  });

  it('shows the Monday second-period subject from the class timetable', async () => {
    renderToday();
    const table = await screen.findByRole('table', { name: strings.design.week });
    const row = within(table).getByRole('rowheader', { name: '2' }).closest('tr')!;
    expect(within(row).getAllByRole('cell')[0]).toHaveAttribute('title', strings.subjects.MATH);
  });

  it('keeps the actionable lesson first even when it is missing from the timetable', async () => {
    const classroom = school as ClassResponse;
    vi.mocked(getClass).mockResolvedValue({
      ...classroom,
      timetable: [{ ...classroom.timetable[0], day: 'MON', period: 1, slot_id: 'MON-1-6A' }],
    });
    renderToday();
    const lessons = await screen.findByRole('region', { name: t.allLessonsTitle });
    await within(lessons).findByText(t.everyonePresent);
    const rows = within(lessons).getAllByRole('article');
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByLabelText(t.noteLabel)).toBeVisible();
    expect(within(rows[1]).getByText(t.everyonePresent)).toBeVisible();
  });

  it('derives the next steps from the data', async () => {
    renderToday();
    expect(await screen.findByText(t.todoNote(2))).toBeInTheDocument();
    expect(screen.getByText(t.todoGuidance('Elif D.'))).toBeInTheDocument();
  });

  it('disables the button and says why for a four character note', async () => {
    renderToday();
    const note = await screen.findByLabelText(t.noteLabel);
    await userEvent.type(note, 'abcd');
    expect(screen.getByRole('button', { name: t.prepare })).toBeDisabled();
    expect(screen.getByText(t.noteTooShort(5))).toBeInTheDocument();
  });

  it('saves the note, generates the package and opens it', async () => {
    const router = renderToday();
    await userEvent.type(await screen.findByLabelText(t.noteLabel), '3 ile bölünebilme');
    await userEvent.click(screen.getByRole('button', { name: t.prepare }));
    expect(await screen.findByRole('heading', { name: 'review page' })).toBeInTheDocument();
    expect(postNote).toHaveBeenCalledWith({
      slot_id: 'MON-2-6A',
      date: '2026-12-14',
      text: '3 ile bölünebilme',
    });
    expect(router.state.location.pathname).toBe(`/teacher/package/${reviewPackage.id}`);
  });

  it('waits for the saved note to be cleared before generating a package', async () => {
    const data = structuredClone(fixture);
    const key = { slot_id: data.slots[0].slot_id, date: data.date };
    data.slots[0].note = { ...key, author_id: 'T', text: 'Önceki ders notu' };
    vi.mocked(getMissed).mockResolvedValue(data);
    let finishDelete!: () => void;
    vi.mocked(deleteNote).mockReturnValue(new Promise<void>((resolve) => (finishDelete = resolve)));
    renderToday();
    const note = await screen.findByDisplayValue('Önceki ders notu');
    await userEvent.clear(note);
    await userEvent.click(screen.getByRole('button', { name: t.prepare }));
    expect(deleteNote).toHaveBeenCalledWith(key.slot_id, key.date);
    expect(generatePackage).not.toHaveBeenCalled();
    finishDelete();
    expect(await screen.findByRole('heading', { name: 'review page' })).toBeInTheDocument();
    expect(generatePackage).toHaveBeenCalledWith(key);
  });

  it('keeps the form open when clearing the note fails', async () => {
    vi.mocked(generatePackage).mockRejectedValueOnce(new ApiError('AI_UNAVAILABLE', 'down', 503));
    vi.mocked(deleteNote).mockRejectedValue(new ApiError('NETWORK_ERROR', 'offline'));
    renderToday();
    const note = await screen.findByLabelText(t.noteLabel);
    await userEvent.type(note, 'Dersin ilk notu');
    await userEvent.click(screen.getByRole('button', { name: t.prepare }));
    await screen.findByText(strings.errors.AI_UNAVAILABLE.title);
    vi.mocked(generatePackage).mockClear();
    await userEvent.clear(note);
    await userEvent.click(screen.getByRole('button', { name: t.prepare }));
    expect(deleteNote).toHaveBeenCalledOnce();
    expect(generatePackage).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: t.prepare })).toBeEnabled();
  });

  it('shows the AI error in Turkish and does not switch to demo by itself', async () => {
    vi.mocked(generatePackage).mockRejectedValue(new ApiError('AI_UNAVAILABLE', 'down', 503));
    renderToday();
    await userEvent.click(await screen.findByRole('button', { name: t.prepare }));
    expect(await screen.findByText(strings.errors.AI_UNAVAILABLE.title)).toBeInTheDocument();
    expect(deleteNote).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: t.prepare })).toBeEnabled();
  });

  it('shows open package and its verdict when a package exists', async () => {
    const withPackage = structuredClone(fixture);
    withPackage.slots[0].package = { id: 'PKG-1', status: 'review', verdict: 'REVIEW' };
    vi.mocked(getMissed).mockResolvedValue(withPackage);
    renderToday();
    expect(await screen.findByRole('link', { name: t.openPackage })).toHaveAttribute(
      'href',
      '/teacher/package/PKG-1',
    );
    expect(screen.getByText(strings.status.verdict.REVIEW)).toBeInTheDocument();
    expect(screen.getByText(t.underReview).nextElementSibling).toHaveTextContent('1');
  });

  it('counts distinct students who finished every assigned package on the selected day', async () => {
    const { rows } = board as DashboardResponse;
    vi.mocked(getDashboard).mockResolvedValue({
      ...(board as DashboardResponse),
      rows: [
        { ...rows[0], state: 'done' },
        { ...rows[0], package_id: 'another', state: 'in_progress' },
        { ...rows[1], state: 'done' },
      ],
    });
    renderToday();
    expect(await screen.findByText('1/2')).toBeVisible();
    expect(getDashboard).toHaveBeenCalledWith(fixture.class_id, fixture.date);
    expect(screen.getByText(t.underReview).nextElementSibling).toHaveTextContent('0');
  });

  it('keeps lessons available and allows retry when the progress counter fails', async () => {
    vi.mocked(getDashboard).mockRejectedValueOnce(new Error('offline'));
    renderToday();
    expect(await screen.findByText(t.progressUnavailable)).toBeInTheDocument();
    expect(screen.getByLabelText(t.noteLabel)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: strings.states.retry }));
    await screen.findByText('1/3');
  });

  it('shows the empty state when everyone came', async () => {
    vi.mocked(getMissed).mockResolvedValue({ ...fixture, slots: [] });
    renderToday();
    expect(await screen.findByText(t.empty)).toBeInTheDocument();
  });

  it('lets the teacher pick a curriculum topic and previews student catch-up modules', async () => {
    const router = renderToday();
    await userEvent.click(await screen.findByRole('button', { name: t.modeTopic }));
    const select = screen.getByLabelText(t.topicSelectLabel);
    await userEvent.selectOptions(select, 'MAT.6.1.2');

    expect(screen.getByText(/MAT\.6\.1\.2 · Bölünebilme kuralları/)).toBeVisible();
    expect(screen.getByText(t.moduleVideo)).toBeVisible();
    expect(screen.getByText(t.moduleHomework)).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: t.prepare }));
    expect(await screen.findByRole('heading', { name: 'review page' })).toBeInTheDocument();
    expect(postNote).toHaveBeenCalledWith(
      expect.objectContaining({
        slot_id: 'MON-2-6A',
        date: '2026-12-14',
        text: expect.stringContaining('MAT.6.1.2'),
      }),
    );
    expect(router.state.location.pathname).toBe(`/teacher/package/${reviewPackage.id}`);
  });
});
