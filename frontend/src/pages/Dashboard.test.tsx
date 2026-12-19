import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { getDashboard } from '../api/client';
import { DEMO_CLASS_ID, DEMO_DATE, formatLongDate } from '../lib/demo';
import { strings } from '../lib/strings';
import Dashboard from './Dashboard';

vi.mock('../api/client', async (importOriginal) => {
  const original = await importOriginal<typeof import('../api/client')>();
  const { mockRequest } = await import('../api/mocks');
  return {
    ...original,
    getDashboard: vi.fn((classId: string, date: string) =>
      mockRequest('GET', `/dashboard?class_id=${classId}&date=${date}`),
    ),
    getClass: (classId: string) => mockRequest('GET', `/classes/${classId}`),
  };
});

const d = strings.pages.dashboard;
const progress = strings.status.progress;

async function renderBoard() {
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>,
  );
  return screen.findByRole('list', { name: d.countsLabel });
}

describe('Dashboard', () => {
  it('queries and displays the same lesson date as the teacher screen', async () => {
    await renderBoard();
    expect(getDashboard).toHaveBeenCalledWith(DEMO_CLASS_ID, DEMO_DATE);
    expect(screen.getByText(d.date(formatLongDate(DEMO_DATE)))).toBeVisible();
  });

  it('shows one done, one stuck and one not started', async () => {
    const counts = await renderBoard();
    for (const [label, value] of [
      [progress.done, '1'],
      [progress.stuck, '1'],
      [progress.not_started, '1'],
      [progress.in_progress, '0'],
    ]) {
      const item = within(counts).getByText(label).closest('li') as HTMLElement;
      expect(within(item).getByText(value)).toBeVisible();
    }
  });

  it('shows the guidance alert for Elif without a reason', async () => {
    await renderBoard();
    expect(screen.getByText(d.guidanceText('Elif D.', 5))).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: d.notifyGuidance }));
    expect(screen.getByRole('button', { name: `✓ ${d.notifiedGuidance}` })).toBeVisible();
  });

  it('computes the most missed question and lets the teacher mark study', async () => {
    await renderBoard();
    const top = screen.getByRole('heading', { name: d.topStuckTitle }).closest('section');
    expect(within(top as HTMLElement).getByText('Hangi sayı 9 ile tam bölünür?')).toBeVisible();
    const buttons = screen.getAllByRole('button', { name: d.addToStudy });
    expect(buttons).toHaveLength(2);
    await userEvent.click(buttons[0]);
    expect(screen.getByRole('button', { name: `✓ ${d.addedToStudy}` })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
