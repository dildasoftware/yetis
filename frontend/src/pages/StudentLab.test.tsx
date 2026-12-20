import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { fenlabEmbedUrl } from '../lib/fenlab';
import { strings } from '../lib/strings';
import StudentLab from './StudentLab';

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
});
