import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MATHLAB_THEMES, MATHLAB_WORKSHOPS, matlabEmbedUrl } from '../lib/matlab';
import { strings } from '../lib/strings';
import StudentLab from './StudentLab';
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
const s = strings.pages.studentLab;

function renderLessons() {
  const router = createMemoryRouter(
    [
      { path: '/student/:id/lessons', element: <StudentLessons /> },
      { path: '/student/:id/lab', element: <StudentLab /> },
      { path: '/student/:id/package/:pid', element: <h1>package page</h1> },
    ],
    { initialEntries: ['/student/S6A-01/lessons'] },
  );
  render(<RouterProvider router={router} />);
}

function renderLab(entry = '/student/S6A-01/lab?tab=math') {
  const router = createMemoryRouter(
    [
      { path: '/student/:id/lab', element: <StudentLab /> },
      { path: '/student/:id/lessons', element: <h1>lessons page</h1> },
      { path: '/student/:id', element: <h1>packages page</h1> },
    ],
    { initialEntries: [entry] },
  );
  render(<RouterProvider router={router} />);
}

describe('MatLab integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('validates allowed MatLab embed filenames and optional step parameter', () => {
    expect(matlabEmbedUrl('tema1-sayilar.html')).toBe('/matlab/tema1-sayilar.html');
    expect(matlabEmbedUrl('tema1-sayilar.html', 2)).toBe('/matlab/tema1-sayilar.html?step=2');
    expect(matlabEmbedUrl('tema5-istatistik.html')).toBe('/matlab/tema5-istatistik.html');
    expect(matlabEmbedUrl('tema1-sayilar.html', 0)).toBe('/matlab/tema1-sayilar.html?step=0');
    expect(matlabEmbedUrl('tema1-sayilar.html', 9)).toBe('/matlab/tema1-sayilar.html?step=9');
    expect(matlabEmbedUrl('tema1-sayilar.html', -1)).toBeNull();
    expect(matlabEmbedUrl('tema1-sayilar.html', 10)).toBeNull();
    expect(matlabEmbedUrl('tema1-sayilar.html', 1.5)).toBeNull();
    expect(matlabEmbedUrl('../secret.html')).toBeNull();
    expect(matlabEmbedUrl('tema6-foo.html')).toBeNull();
    expect(matlabEmbedUrl('https://evil.example/tema1-sayilar.html')).toBeNull();
  });

  it('shows MatLab tags and exact step iframes only on Lab tab for MAT.6.1.1..MAT.6.1.4', async () => {
    const user = userEvent.setup();
    renderLessons();

    expect(await screen.findByRole('heading', { name: l.title })).toBeVisible();
    const sidebar = screen.getByRole('complementary', {
      name: l.topicsTitle(strings.subjects.MATH),
    });

    for (const workshop of MATHLAB_WORKSHOPS) {
      const outcomeId = workshop.outcomeIds[0];
      const topicBtn = within(sidebar).getByRole('button', { name: new RegExp(outcomeId) });
      expect(within(topicBtn).getByText(l.hasMatlab)).toBeVisible();

      await user.click(topicBtn);
      // Video tab must never render an iframe.
      expect(document.querySelector('iframe')).toBeNull();

      await user.click(screen.getByRole('tab', { name: new RegExp(l.tabLab) }));
      const frame = await screen.findByTitle(workshop.title);
      expect(frame.tagName).toBe('IFRAME');
      expect(frame).toHaveAttribute('src', `/matlab/tema1-sayilar.html?step=${workshop.step}`);
      expect(screen.getByRole('link', { name: l.labOpenAllMath })).toHaveAttribute(
        'href',
        '/student/S6A-01/lab?tab=math',
      );
    }
  });

  it('renders all 5 MatLab theme tabs on /student/S6A-01/lab?tab=math and switches iframe src', async () => {
    const user = userEvent.setup();
    renderLab('/student/S6A-01/lab?tab=math');

    const tabs = await screen.findByRole('tablist', { name: s.mathSelectorLabel });
    const allTabs = within(tabs).getAllByRole('tab');
    expect(allTabs).toHaveLength(5);

    for (const theme of MATHLAB_THEMES) {
      const tabBtn = within(tabs).getByRole('tab', {
        name: new RegExp(theme.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      });
      await user.click(tabBtn);
      expect(tabBtn).toHaveAttribute('aria-selected', 'true');
      const frame = await screen.findByTitle(theme.title);
      expect(frame.tagName).toBe('IFRAME');
      expect(frame).toHaveAttribute('src', `/matlab/${theme.file}`);
    }
  });
});
