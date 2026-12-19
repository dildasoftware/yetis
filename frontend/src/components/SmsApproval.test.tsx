import approved from '@contracts/package_approved.json';
import missed from '@contracts/missed_2026-12-14.json';
import message from '@contracts/parent_message.json';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { getSmsHistory, recordSms } from '../api/client';
import type { Package } from '../api/types';
import { strings } from '../lib/strings';
import { SmsApproval } from './SmsApproval';

vi.mock('../api/client', async (original) => ({
  ...(await original<typeof import('../api/client')>()),
  getSchoolSession: async () => ({ role: 'teacher', setup: false }),
  getMissed: async () => missed,
  getParentMessage: async () => message,
  getSmsHistory: vi.fn(),
  recordSms: vi.fn(),
}));

it('shows the server timestamp, simulated receipt and one history entry after a repeat', async () => {
  const user = userEvent.setup();
  const s = strings.journey;
  const delivery = {
    status: 'simulated' as const,
    package_id: approved.id,
    student_id: message.student_id,
    text: message.text,
    created: 1800000000,
  };
  vi.mocked(getSmsHistory).mockResolvedValueOnce([]).mockResolvedValue([delivery]);
  vi.mocked(recordSms)
    .mockResolvedValueOnce({ ...delivery, duplicate: false })
    .mockResolvedValue({ ...delivery, duplicate: true });
  render(<SmsApproval pkg={approved as Package} />);
  expect(await screen.findByText(s.noHistory)).toBeVisible();
  const send = await screen.findByRole('button', { name: s.record });
  expect(screen.getByText(s.sender)).toBeVisible();
  await user.click(send);
  const time = screen.getByText((_, el) => el?.tagName === 'TIME');
  expect(time).toHaveAttribute('dateTime', new Date(delivery.created * 1000).toISOString());
  expect(await screen.findByRole('status')).toHaveTextContent(s.simulated);
  await user.click(send);
  expect(await screen.findByText(new RegExp(s.duplicate.split('.')[0]))).toBeVisible();
  const history = within(await screen.findByRole('list'));
  expect(history.getAllByRole('listitem')).toHaveLength(1);
  expect(history.getByText(message.text)).toBeVisible();
  expect(recordSms).toHaveBeenCalledWith(approved.id, message.student_id);
});
