import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockRequest, resetMocks } from '../api/mocks';
import { strings } from '../lib/strings';
import PrintA4 from './PrintA4';
import { getContentLinks } from '../api/client';
import { simulation } from '../test/simulation';

vi.mock('../api/client', async (importOriginal) => {
  const original = await importOriginal<typeof import('../api/client')>();
  const { mockRequest: call } = await import('../api/mocks');
  return {
    ...original,
    getPackage: (id: string) => call('GET', `/packages/${id}`),
    getContentLinks: vi.fn().mockResolvedValue([]),
  };
});

const p = strings.pages.printA4;
const ID = 'PKG-2026-12-14-MON-2-6A';

function renderPrint() {
  const router = createMemoryRouter([{ path: '/print/:pid', element: <PrintA4 /> }], {
    initialEntries: [`/print/${ID}`],
  });
  render(<RouterProvider router={router} />);
}

describe('PrintA4', () => {
  beforeEach(() => resetMocks());

  it('prints the approved package with the answer key on its own page', async () => {
    renderPrint();
    expect(await screen.findByRole('heading', { name: p.answersTitle })).toBeVisible();
    expect(screen.getByText(p.answer('B', '315'))).toBeVisible();
    expect(screen.getByRole('button', { name: p.print })).toBeVisible();
    expect(screen.queryByText(/Ahmet|Zeynep|Mert|Elif/)).toBeNull();
  });

  it('prints the simulation name, internet requirement and attribution without a frame', async () => {
    vi.mocked(getContentLinks).mockResolvedValueOnce([simulation]);
    renderPrint();
    expect(await screen.findByText(new RegExp(simulation.title))).toHaveTextContent(p.needsInternet);
    expect(screen.getByText(new RegExp('University of Colorado Boulder'))).toBeVisible();
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('refuses a package that is not approved', async () => {
    await mockRequest('POST', '/packages/generate', {});
    renderPrint();
    expect(await screen.findByText(p.notApproved)).toBeVisible();
    expect(screen.queryByRole('button', { name: p.print })).toBeNull();
  });
});
