import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { getReturnPlan } from '../api/client';
import { ReturnPlan } from './ReturnPlan';
import { strings } from '../lib/strings';

vi.mock('../api/client', async (original) => ({
  ...(await original<typeof import('../api/client')>()),
  getHealth: async () => ({ mode: 'DEMO' }),
  getReturnPlan: vi.fn(),
}));

it('links only approved package steps in the selected five-week plan', async () => {
  const item = {
    subject: 'MATH' as const,
    order: 1,
    is_estimated: true as const,
    level: 1 as const,
  };
  vi.mocked(getReturnPlan).mockResolvedValue([
    { ...item, is_estimated: false, outcome_id: 'A', text: 'Birinci', package_id: 'p1' },
    { ...item, outcome_id: 'B', text: 'İkinci', package_id: null },
    { ...item, outcome_id: 'C', text: 'Üçüncü', level: 2, package_id: null },
  ]);
  render(
    <MemoryRouter>
      <ReturnPlan student="S6A-01" />
    </MemoryRouter>,
  );
  const list = await screen.findByRole('list');
  expect(within(list).getByText(/Onaylı ders kaydı/)).toBeVisible();
  expect(within(list).getAllByText(/Tahmini konu/)).toHaveLength(2);
  expect(getReturnPlan).toHaveBeenCalledWith('S6A-01', '2026-11-10', '2026-12-14');
  expect(within(list).getByRole('link')).toHaveAttribute('href', '/student/S6A-01/package/p1');
  expect(within(list).getByText(strings.returnPlan.waiting)).toBeVisible();
  expect(within(list).getByText(strings.returnPlan.school)).toBeVisible();
  expect(within(list).queryByRole('button')).not.toBeInTheDocument();

  vi.mocked(getReturnPlan).mockResolvedValueOnce([]);
  await userEvent.click(screen.getByRole('button', { name: strings.returnPlan.apply }));
  expect(await screen.findByText(strings.returnPlan.empty)).toBeVisible();
  expect(getReturnPlan).toHaveBeenCalledTimes(2);
  expect(getReturnPlan).toHaveBeenLastCalledWith('S6A-01', '2026-11-10', '2026-12-14');
});
