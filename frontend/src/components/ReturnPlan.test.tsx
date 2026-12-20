import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { getReturnPlan, prepareReturnPackage } from '../api/client';
import { ReturnPlan } from './ReturnPlan';
import { strings } from '../lib/strings';

vi.mock('../api/client', async (original) => ({
  ...(await original<typeof import('../api/client')>()),
  getHealth: async () => ({ mode: 'DEMO' }),
  getReturnPlan: vi.fn(),
  prepareReturnPackage: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(getReturnPlan).mockReset();
});

function setup(teacher = false) {
  const user = userEvent.setup();
  const { container } = render(
    <MemoryRouter>
      <ReturnPlan student="S6A-01" teacher={teacher} />
    </MemoryRouter>,
  );
  return {
    user,
    show: async () => {
      const button = await screen.findByRole('button', { name: strings.returnPlan.apply });
      const dialog = container.querySelector('dialog')!;
      dialog.showModal = () => dialog.setAttribute('open', '');
      await user.click(button);
      return dialog;
    },
  };
}

it('refreshes unchanged dates and opens the full plan with only approved student links', async () => {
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
  const view = setup();
  const preview = await screen.findByRole('list');
  expect(within(preview).getAllByRole('listitem')).toHaveLength(1);
  const dialog = await view.show();
  const list = await within(dialog).findByRole('list');
  expect(getReturnPlan).toHaveBeenCalledTimes(2);
  expect(within(list).getByText(/Onaylı ders kaydı/)).toBeVisible();
  expect(within(list).getAllByText(/Tahmini konu/)).toHaveLength(2);
  expect(getReturnPlan).toHaveBeenCalledWith('S6A-01', '2026-11-10', '2026-12-14');
  expect(within(list).getByRole('link')).toHaveAttribute('href', '/student/S6A-01/package/p1');
  expect(within(list).getByText(strings.returnPlan.waiting)).toBeVisible();
  expect(within(list).getByText(strings.returnPlan.school)).toBeVisible();
  expect(within(list).queryByRole('button')).not.toBeInTheDocument();
});

it('uses the submitted dates, recovers from a request error and shows an empty plan', async () => {
  vi.mocked(getReturnPlan)
    .mockResolvedValueOnce([])
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce([]);
  const view = setup();
  await screen.findByText(strings.returnPlan.empty);
  fireEvent.change(screen.getByLabelText(strings.returnPlan.from), {
    target: { value: '2026-01-01' },
  });
  fireEvent.change(screen.getByLabelText(strings.returnPlan.to), {
    target: { value: '2026-01-31' },
  });
  const dialog = await view.show();
  expect(getReturnPlan).toHaveBeenLastCalledWith('S6A-01', '2026-01-01', '2026-01-31');
  await view.user.click(await within(dialog).findByRole('button', { name: strings.states.retry }));
  expect(await within(dialog).findByText(strings.returnPlan.empty)).toBeVisible();
  expect(getReturnPlan).toHaveBeenCalledTimes(3);
});

it('keeps the previous plan and avoids sending reversed dates', async () => {
  vi.mocked(getReturnPlan).mockResolvedValue([]);
  const view = setup(true);
  await screen.findByText(strings.returnPlan.empty);
  fireEvent.change(screen.getByLabelText(strings.returnPlan.from), {
    target: { value: '2026-12-15' },
  });
  const dialog = await view.show();
  expect(dialog.open).toBe(false);
  expect(screen.getByRole('alert')).toHaveTextContent(strings.returnPlan.invalid);
  expect(getReturnPlan).toHaveBeenCalledTimes(1);
});

it('shares an in-flight teacher preparation between the plan and the card', async () => {
  vi.mocked(getReturnPlan).mockResolvedValue([
    {
      subject: 'MATH',
      order: 1,
      is_estimated: true,
      level: 1,
      outcome_id: 'A',
      text: 'Birinci',
      package_id: null,
    },
  ]);
  let fail!: (reason: Error) => void;
  vi.mocked(prepareReturnPackage).mockImplementationOnce(
    () =>
      new Promise((_, reject) => {
        fail = reject;
      }),
  );
  const view = setup(true);
  const dialog = await view.show();
  await view.user.click(
    await within(dialog).findByRole('button', { name: strings.returnPlan.prepare }),
  );
  expect(
    await within(dialog).findByRole('button', { name: strings.returnPlan.preparing }),
  ).toBeDisabled();
  dialog.removeAttribute('open');
  fireEvent(dialog, new Event('close'));
  expect(screen.getByRole('button', { name: strings.returnPlan.preparing })).toBeDisabled();
  fail(new Error('offline'));
  expect(await screen.findByRole('alert')).toHaveTextContent(strings.returnPlan.prepareError);
  expect(prepareReturnPackage).toHaveBeenCalledTimes(1);
});
