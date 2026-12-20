import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getContentLinks } from '../api/client';
import { mockRequest, resetMocks } from '../api/mocks';
import { strings } from '../lib/strings';
import StudentPackage from './StudentPackage';
import StudentPackages from './StudentPackages';

// Sahte API'yi gerçekten kullanır: doğru/yanlış kararını istemci değil mock sunucu verir.
vi.mock('../api/client', async (importOriginal) => {
  const original = await importOriginal<typeof import('../api/client')>();
  const { mockRequest } = await import('../api/mocks');
  return {
    ...original,
    getPackage: (id: string) => mockRequest('GET', `/packages/${id}`),
    getStudentPackages: (id: string) => mockRequest('GET', `/students/${id}/packages`),
    postProgress: (body: unknown) => mockRequest('POST', '/progress', body),
    getContentLinks: vi.fn().mockResolvedValue([]),
  };
});

const s = strings.pages.studentPackage;
const PACKAGE = 'PKG-2026-12-14-MON-2-6A';

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/student/:id', element: <StudentPackages /> },
      { path: '/student/:id/package/:pid', element: <StudentPackage /> },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
}

async function reachQuestions(user: ReturnType<typeof userEvent.setup>) {
  renderAt(`/student/S6A-01/package/${PACKAGE}`);
  await user.click(await screen.findByRole('button', { name: s.startLearning }));
  while (!screen.queryByRole('button', { name: s.startQuestions })) {
    await user.click(screen.getByRole('button', { name: s.nextSentence }));
  }
  await user.click(screen.getByRole('button', { name: s.startQuestions }));
}

// Önceki yanıt gelene kadar seçenekler kilitli; tıklamadan önce açılmasını bekle.
async function choice(label: string) {
  const button = await screen.findByRole('button', { name: new RegExp(`^${label}`) });
  await waitFor(() => expect(button).toBeEnabled());
  return button;
}

describe('student path', () => {
  beforeEach(() => {
    sessionStorage.clear();
    resetMocks();
  });

  it('hides a package under teacher review from the student list', async () => {
    await mockRequest('POST', '/packages/generate', {});
    renderAt('/student/S6A-01');
    expect(await screen.findByText(strings.pages.studentPackages.empty)).toBeVisible();
    expect(screen.queryByRole('region', { name: strings.pages.studentPackages.boxes })).toBeNull();
  });

  it('does not open a package missing from the student list', async () => {
    renderAt('/student/S6A-01/package/unknown');
    expect(await screen.findByText(strings.errors.NOT_FOUND.title)).toBeVisible();
    expect(screen.queryByRole('button', { name: s.startLearning })).toBeNull();
  });

  it('lists the waiting lesson with its topic and a start link', async () => {
    renderAt('/student/S6A-01');
    expect(await screen.findByRole('heading', { name: 'Bölünebilme kuralları' })).toBeVisible();
    const boxes = screen.getByRole('region', { name: strings.pages.studentPackages.boxes });
    expect(within(boxes).getAllByRole('listitem')).toHaveLength(1);
    expect(boxes).toHaveTextContent(strings.status.progress.not_started);
    expect(boxes).toHaveTextContent(strings.journey.completed(0, 1));
    expect(screen.getByRole('link', { name: strings.pages.studentPackages.start })).toHaveAttribute(
      'href',
      `/student/S6A-01/package/${PACKAGE}`,
    );
  });

  it('renders the Beceri Adası game frame at the bottom of Telafilerim', async () => {
    const g = strings.pages.studentPackages.game;
    renderAt('/student/S6A-01');
    expect(await screen.findByRole('region', { name: g.title })).toBeVisible();
    expect(screen.getByTitle(g.frameTitle)).toHaveAttribute('src', '/games/beceri-adasi.html');
    expect(screen.getByRole('link', { name: new RegExp(g.openFullscreen) })).toHaveAttribute(
      'href',
      '/games/beceri-adasi.html',
    );
  });

  it('shows the hint after the first wrong answer and steps after the second', async () => {
    const user = userEvent.setup();
    await reachQuestions(user);
    await user.click(await choice('214'));
    expect(await screen.findByText(s.hintTitle)).toBeVisible();
    expect(screen.getByText(s.yourAnswer)).toBeVisible();
    await user.click(await choice('422'));
    expect(await screen.findByText(s.stepsTitle)).toBeVisible();
    expect(screen.getByText('3 + 1 + 5 = 9.')).toBeVisible();
  });

  it('gives a hint on request without counting it as wrong', async () => {
    const user = userEvent.setup();
    await reachQuestions(user);
    await user.click(await screen.findByRole('button', { name: s.askHint }));
    expect(screen.getByText(s.hintTitle)).toBeVisible();
    expect(screen.queryByText(s.yourAnswer)).toBeNull();
  });

  it('reopens the remaining question with its saved hint and skips finished questions', async () => {
    const user = userEvent.setup();
    for (const [question_id, choice_index] of [
      ['Q1', 0],
      ['Q1', 0],
      ['Q3', 0],
      ['Q2', 0],
    ]) {
      await mockRequest('POST', '/progress', {
        student_id: 'S6A-01',
        package_id: PACKAGE,
        channel: 'app',
        question_id,
        choice_index,
      });
    }
    renderAt(`/student/S6A-01/package/${PACKAGE}`);
    expect(await screen.findByText(s.questionOf(2, 3))).toBeVisible();
    expect(screen.getByText(s.hintTitle)).toBeVisible();
    await user.click(await choice('126 TL'));
    await user.click(await screen.findByRole('button', { name: s.finish }));
    expect(await screen.findByRole('heading', { name: s.doneTitle })).toBeVisible();
  });

  it('reaches the finish screen after three questions', async () => {
    const user = userEvent.setup();
    await reachQuestions(user);
    // Q1 doğru, Q2 iki yanlışla adımlara düşer, Q3 doğru: hepsi "çözüldü" sayılır.
    const picks = [['315'], ['124 TL', '152 TL'], ['243']];
    for (const [index, labels] of picks.entries()) {
      for (const label of labels) await user.click(await choice(label));
      await screen.findByText(s.feelingTitle);
      const last = index === picks.length - 1;
      await user.click(screen.getByRole('button', { name: last ? s.finish : s.nextQuestion }));
    }
    expect(await screen.findByRole('heading', { name: s.doneTitle })).toBeVisible();
    expect(getContentLinks).not.toHaveBeenCalled();
    expect(screen.queryByText(s.moreTitle)).toBeNull();
  });
});
