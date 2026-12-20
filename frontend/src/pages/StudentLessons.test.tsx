import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { strings } from '../lib/strings';
import StudentLessons from './StudentLessons';

vi.mock('../api/client', async (importOriginal) => {
  const original = await importOriginal<typeof import('../api/client')>();
  const { mockRequest } = await import('../api/mocks');
  return {
    ...original,
    getStudentPackages: (id: string) => mockRequest('GET', `/students/${id}/packages`),
  };
});

const l = strings.pages.studentLessons;

function renderLessons() {
  const router = createMemoryRouter(
    [
      { path: '/student/:id/lessons', element: <StudentLessons /> },
      { path: '/student/:id/package/:pid', element: <h1>package page</h1> },
    ],
    { initialEntries: ['/student/S6A-01/lessons'] },
  );
  render(<RouterProvider router={router} />);
}

describe('StudentLessons', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('displays 6th-grade subjects and marks Türkçe and Sosyal Bilgiler as preparing', async () => {
    renderLessons();
    expect(await screen.findByRole('heading', { name: l.title })).toBeVisible();
    expect(screen.getByRole('button', { name: /Matematik/ })).toBeVisible();
    expect(screen.getByRole('button', { name: /Fen Bilimleri/ })).toBeVisible();
    expect(screen.getAllByText(l.comingSoon)).toHaveLength(2);
  });

  it('filters topics by search query', async () => {
    const user = userEvent.setup();
    renderLessons();

    const search = await screen.findByPlaceholderText(l.searchPlaceholder);
    await user.type(search, 'asal');
    expect(screen.getByText('MAT.6.1.3')).toBeVisible();
    expect(screen.queryByText('MAT.6.1.1')).toBeNull();
  });

  it('shows Eğitim videosu (external links only), Lab (PhET embed + switcher), and persistent Ödev checklist', async () => {
    const user = userEvent.setup();
    renderLessons();

    await user.click(await screen.findByRole('button', { name: /Fen Bilimleri/ }));
    expect((await screen.findAllByText('FB.6.6.1'))[0]).toBeVisible();

    const tabs = screen.getByRole('tablist', { name: l.tabsLabel });
    expect(within(tabs).getByRole('tab', { name: new RegExp(l.tabVideo) })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(tabs).getByRole('tab', { name: new RegExp(l.tabLab) })).toBeVisible();
    expect(within(tabs).getByRole('tab', { name: new RegExp(l.tabHomework) })).toBeVisible();

    // EBA & MEBİ must never be framed as iframe; only external links.
    const externalLinks = screen.getAllByRole('link', { name: new RegExp(l.videoOpen) });
    expect(externalLinks).toHaveLength(2);
    for (const anchor of externalLinks) {
      expect(anchor).toHaveAttribute('target', '_blank');
      expect(anchor).toHaveAttribute('rel', 'noopener noreferrer');
    }
    expect(document.querySelector('iframe')).toBeNull();

    // Lab tab shows verified Turkish PhET HTML5 embed with attribution.
    await user.click(within(tabs).getByRole('tab', { name: new RegExp(l.tabLab) }));
    const frame = await screen.findByTitle('Devre Kurulum Aracı: DC');
    expect(frame.tagName).toBe('IFRAME');
    expect(frame).toHaveAttribute(
      'src',
      'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_tr.html',
    );
    expect(screen.getByText(/University of Colorado Boulder/)).toBeVisible();

    // Switching to FB.6.6.2 exposes both PhET labs with switcher tabs.
    await user.click(screen.getByRole('button', { name: /FB\.6\.6\.2/ }));
    await user.click(screen.getByRole('tab', { name: new RegExp(l.tabLab) }));
    const switcher = await screen.findByRole('tablist', { name: l.labSwitcherLabel });
    await user.click(within(switcher).getByRole('tab', { name: 'Bir Telin Direnci' }));
    expect(await screen.findByTitle('Bir Telin Direnci')).toHaveAttribute(
      'src',
      'https://phet.colorado.edu/sims/html/resistance-in-a-wire/latest/resistance-in-a-wire_tr.html',
    );

    // Ödev tab updates persistent progress counter.
    await user.click(screen.getByRole('tab', { name: new RegExp(l.tabHomework) }));
    expect(await screen.findByRole('heading', { name: l.checklistTitle })).toBeVisible();
    expect(screen.getByText(l.checklistProgress(0, 2))).toBeVisible();
    const checks = screen.getAllByRole('checkbox');
    await user.click(checks[0]);
    expect(checks[0]).toBeChecked();
    expect(screen.getByText(l.checklistProgress(1, 2))).toBeVisible();
    expect(localStorage.getItem('yetis:checklist:S6A-01')).toContain('"FB.6.6.2":[0]');
  });

  it('deep-links directly to outcome and lab tab from query params', async () => {
    const router = createMemoryRouter(
      [{ path: '/student/:id/lessons', element: <StudentLessons /> }],
      { initialEntries: ['/student/S6A-01/lessons?outcome=FB.6.6.1&tab=lab'] },
    );
    render(<RouterProvider router={router} />);

    expect(await screen.findByTitle('Devre Kurulum Aracı: DC')).toHaveAttribute(
      'src',
      'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_tr.html',
    );
  });
});
