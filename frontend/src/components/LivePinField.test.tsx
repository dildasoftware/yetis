import { afterEach, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LivePinField } from './LivePinField';
import { strings } from '../lib/strings';
import { getHealth, generatePackage, updatePackage } from '../api/client';
import type { Package } from '../api/types';
import pkg from '@contracts/package_review_v1.json';

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});
it('keeps a PIN for this tab and sends it only to protected operations until cleared', async () => {
  const user = userEvent.setup();
  const fetchMock = vi
    .fn<(url: string, init: RequestInit) => Promise<Response>>()
    .mockImplementation(async () => Response.json({}));
  vi.stubGlobal('fetch', fetchMock);
  const pin = crypto.randomUUID();
  const t = strings.livePin;
  render(<LivePinField />);
  await user.click(screen.getByText(t.title));
  await user.type(screen.getByLabelText(t.label), pin);
  await user.click(screen.getByRole('button', { name: t.save }));
  expect(screen.getByLabelText(t.label)).toHaveValue('');
  await getHealth();
  await generatePackage({ slot_id: pkg.slot_id, date: pkg.date }, true);
  await updatePackage(pkg.id, pkg as Package);
  await user.click(screen.getByRole('button', { name: t.clear }));
  await generatePackage({ slot_id: pkg.slot_id, date: pkg.date });
  const sent = fetchMock.mock.calls.map(
    ([, init]) => new Headers(init.headers).get('X-Live-Pin') === pin,
  );
  expect(sent).toEqual([false, true, true, false]);
});
