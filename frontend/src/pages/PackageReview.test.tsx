import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockRequest, resetMocks } from '../api/mocks';
import type { Package } from '../api/types';
import { strings } from '../lib/strings';
import PackageReview from './PackageReview';

// Örnek akış: üret → REJECT, düzelt → PASS v2, onay → approved.
// Bir testte paketin denetim biçimini değiştirmek için.
const override = vi.hoisted(() => ({ mode: null as string | null }));

vi.mock('../api/client', async (importOriginal) => {
  const original = await importOriginal<typeof import('../api/client')>();
  const { mockRequest: call } = await import('../api/mocks');
  return {
    ...original,
    getPackage: async (id: string) => {
      const pkg = (await call('GET', `/packages/${id}`)) as Package;
      if (override.mode && pkg.quality) pkg.quality.mode = override.mode as never;
      return pkg;
    },
    updatePackage: (id: string, pkg: Package) => call('PUT', `/packages/${id}`, pkg),
    approvePackage: (id: string, body: unknown) => call('POST', `/packages/${id}/approve`, body),
    rejectPackage: (id: string, reason: string) =>
      call('POST', `/packages/${id}/reject`, { reason }),
    getParentMessage: (id: string, student: string) =>
      call('GET', `/packages/${id}/parent-message?student_id=${student}`),
  };
});

const r = strings.pages.packageReview;
const ID = 'PKG-2026-12-14-MON-2-6A';

async function renderReview() {
  await mockRequest('POST', '/packages/generate', {});
  const router = createMemoryRouter(
    [{ path: '/teacher/package/:id', element: <PackageReview /> }],
    {
      initialEntries: [`/teacher/package/${ID}`],
    },
  );
  const view = render(<RouterProvider router={router} />);
  await screen.findByRole('heading', { name: r.checksTitle });
  return view;
}

describe('PackageReview', () => {
  beforeEach(() => {
    resetMocks();
    override.mode = null;
  });

  it('marks both findings inside the text with the check name', async () => {
    const { container } = await renderReview();
    const marks = container.querySelectorAll('mark[data-check]');
    expect(marks).toHaveLength(2);
    expect(marks[0]).toHaveTextContent(r.findingMark(r.checkNames.VISUAL));
    expect(marks[0]).toHaveTextContent('kırmızıyla gösterilen rakamları');
    expect(marks[1]).toHaveTextContent('214');
  });

  it('shows a Turkish tag on each mark instead of the raw check code', async () => {
    const { container } = await renderReview();
    const tags = [...container.querySelectorAll('mark .markTag')].map((t) => t.textContent);
    expect(tags).toEqual([r.checkTags.VISUAL, r.checkTags.ANSWER]);
  });

  it('labels a rules-only check so the badge is never empty', async () => {
    override.mode = 'RULES';
    await renderReview();
    expect(screen.getByText(r.checkedMode.RULES)).toBeVisible();
  });

  it('explains the answer block and offers no warning override', async () => {
    await renderReview();
    expect(screen.getByText(r.answerBlocked)).toBeVisible();
    expect(screen.queryByRole('checkbox', { name: r.acknowledge })).toBeNull();
    expect(screen.queryByRole('button', { name: r.approveWithWarnings })).toBeNull();
    expect(screen.queryByRole('button', { name: r.approve })).toBeNull();
  });

  it('moves focus from a finding to its place in the text', async () => {
    await renderReview();
    await userEvent.click(screen.getAllByRole('button', { name: r.showInText })[0]);
    expect(document.activeElement?.tagName).toBe('MARK');
  });

  it('applies the answer suggestion, rechecks and shows PASS version 2', async () => {
    await renderReview();
    expect(screen.getByText(r.deliveryLocked)).toBeVisible();
    expect(screen.queryByRole('link', { name: r.print })).toBeNull();
    const [answerFix] = screen.getAllByRole('button', { name: r.applySuggestion });
    await userEvent.click(answerFix);
    expect(await screen.findByText(r.version(2))).toBeVisible();
    expect(screen.getByText(strings.status.verdict.PASS)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: r.approve }));
    expect(await screen.findByText(`✓ ${r.approved}`)).toBeVisible();
    expect(screen.getByRole('link', { name: r.print })).toHaveAttribute('href', `/print/${ID}`);
  });

  it('opens the editor with the visual finding selected', async () => {
    await renderReview();
    const buttons = screen.getAllByRole('button', { name: r.applySuggestion });
    await userEvent.click(buttons[buttons.length - 1]);
    const summary = screen.getByRole('textbox', { name: r.summaryTitle }) as HTMLTextAreaElement;
    const selected = summary.value.slice(summary.selectionStart, summary.selectionEnd);
    expect(selected).toBe('kırmızıyla gösterilen rakamları');
  });
});
