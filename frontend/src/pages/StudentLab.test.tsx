import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppShell } from '../components/AppShell';
import { DEMO_STUDENT_ID } from '../lib/demo';
import { fenlabEmbedUrl } from '../lib/fenlab';
import { strings } from '../lib/strings';
import Home from './Home';
import StudentLab from './StudentLab';

vi.mock('../api/client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/client')>()),
  getHealth: vi
    .fn()
    .mockResolvedValue({ status: 'ok', mode: 'DEMO', ai_ready: false, features: {} }),
}));

const s = strings.pages.studentLab;

function renderLab(entry = '/student/S6A-01/lab') {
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

describe('StudentLab', () => {
  it('opens the three catalog simulations from the lab and restores a direct selection', async () => {
    const user = userEvent.setup();
    renderLab('/student/S6A-01/lab?tab=phet&exp=CL-PHET-03');
    const selector = screen.getByRole('combobox', { name: s.phetSelect });
    expect(within(selector).getAllByRole('option')).toHaveLength(3);
    expect(screen.getByTitle('Özkütle (Yoğunluk)')).toHaveAttribute(
      'src',
      expect.stringContaining('/density/'),
    );
    await user.selectOptions(selector, 'CL-PHET-02');
    expect(screen.getByTitle('Bir Telin Direnci')).toHaveAttribute(
      'src',
      expect.stringContaining('/resistance-in-a-wire/'),
    );
    expect(screen.getByText(/University of Colorado Boulder/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: s.fenTab }));
    await user.click(screen.getByRole('button', { name: s.phetTab }));
    expect(screen.getByTitle('Devre Kurulum Aracı: DC')).toHaveAttribute(
      'src',
      expect.stringContaining('/circuit-construction-kit-dc/'),
    );
  });

  it('renders the default heat experiment and switches experiments cleanly', async () => {
    const user = userEvent.setup();
    renderLab();

    expect(await screen.findByRole('heading', { name: s.title })).toBeVisible();
    const heatFrame = screen.getByTitle(s.experiments.heat.title);
    expect(heatFrame.tagName).toBe('IFRAME');
    expect(heatFrame).toHaveAttribute('src', '/fenlab/deney1-isi.html');

    const tabs = screen.getByRole('tablist', { name: s.selectorLabel });
    const densityTab = within(tabs).getByRole('tab', {
      name: new RegExp(s.experiments.density.title),
    });
    await user.click(densityTab);

    expect(densityTab).toHaveAttribute('aria-selected', 'true');
    const densityFrame = await screen.findByTitle(s.experiments.density.title);
    expect(densityFrame).toHaveAttribute('src', '/fenlab/deney3-yogunluk.html');
  });

  it('deep-links to the requested experiment via query string', async () => {
    renderLab('/student/S6A-01/lab?exp=circuit');

    const circuitFrame = await screen.findByTitle(s.experiments.circuit.title);
    expect(circuitFrame).toHaveAttribute('src', '/fenlab/deney2-elektrik.html');
    const tabs = screen.getByRole('tablist', { name: s.selectorLabel });
    expect(
      within(tabs).getByRole('tab', { name: new RegExp(s.experiments.circuit.title) }),
    ).toHaveAttribute('aria-selected', 'true');
  });

  it('validates allowed FenLab embed filenames', () => {
    expect(fenlabEmbedUrl('deney1-isi.html')).toBe('/fenlab/deney1-isi.html');
    expect(fenlabEmbedUrl('deney6-gunes-sistemi.html')).toBe('/fenlab/deney6-gunes-sistemi.html');
    expect(fenlabEmbedUrl('../secret.html')).toBeNull();
    expect(fenlabEmbedUrl('https://evil.example/deney1-isi.html')).toBeNull();
    expect(fenlabEmbedUrl('deney7-foo.html')).toBeNull();
  });

  it('defaults /lab route back-links to DEMO_STUDENT_ID', async () => {
    const router = createMemoryRouter(
      [
        { path: '/lab', element: <StudentLab /> },
        { path: '/student/:id/lessons', element: <h1>lessons page</h1> },
        { path: '/student/:id', element: <h1>packages page</h1> },
      ],
      { initialEntries: ['/lab'] },
    );
    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: s.title })).toBeVisible();
    expect(screen.getByRole('link', { name: s.backToLessons })).toHaveAttribute(
      'href',
      `/student/${DEMO_STUDENT_ID}/lessons`,
    );
    expect(screen.getByRole('link', { name: s.backToCatchup })).toHaveAttribute(
      'href',
      `/student/${DEMO_STUDENT_ID}`,
    );
  });

  it('renders the FenLab CTA link on the Home page', () => {
    const router = createMemoryRouter([{ path: '/', element: <Home /> }], {
      initialEntries: ['/'],
    });
    render(<RouterProvider router={router} />);

    expect(screen.getByRole('link', { name: strings.pages.home.labCta })).toHaveAttribute(
      'href',
      `/student/${DEMO_STUDENT_ID}/lab`,
    );
  });

  it('renders the FenLab link in the teacher sidebar on AppShell', async () => {
    const router = createMemoryRouter(
      [
        {
          element: <AppShell />,
          children: [{ path: '/teacher', element: <h1>teacher page</h1> }],
        },
      ],
      { initialEntries: ['/teacher'] },
    );
    render(<RouterProvider router={router} />);

    expect(await screen.findByRole('heading', { name: 'teacher page' })).toBeVisible();
    const sideNav = screen.getByRole('navigation', { name: strings.nav.label });
    expect(within(sideNav).getByRole('link', { name: strings.nav.fenlab })).toHaveAttribute(
      'href',
      '/lab',
    );
  });
});
