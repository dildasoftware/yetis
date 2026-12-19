import { act, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { getContentLinks } from '../api/client';
import type { ContentLink } from '../api/types';
import { strings } from '../lib/strings';
import { LearnMoreCard } from './LearnMoreCard';
import { LearnMoreSection } from './LearnMoreSection';

vi.mock('../api/client', async (original) => ({
  ...(await original<typeof import('../api/client')>()),
  getContentLinks: vi.fn(),
}));
const sim: ContentLink = {
  id: 'circuit',
  kind: 'simulation_embed',
  provider: 'PhET',
  title: 'Devre Kurulum Aracı: DC',
  outcome_ids: ['FB.6.6.1'],
  locale: 'tr',
  requires_login: false,
  needs_internet: true,
  url: 'https://phet.colorado.edu/tr/simulations/circuit-construction-kit-dc',
  embed_url:
    'https://phet.colorado.edu/sims/html/circuit-construction-kit-dc/latest/circuit-construction-kit-dc_tr.html',
  attribution:
    'PhET Interactive Simulations, University of Colorado Boulder, https://phet.colorado.edu',
  verified_by: 'curator',
  verified_on: '2026-12-19',
};
const mebi: ContentLink = {
  ...sim,
  id: 'mebi',
  kind: 'mebi_link',
  provider: 'MEBİ',
  title: 'Ders videosu',
  url: 'https://mebi.eba.gov.tr',
  requires_login: true,
  notes: 'Okulda internetle indir, evde internetsiz izle.',
};
const s = strings.resources;
afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it('shows at most two resources, the simulation credit and the catalog note', async () => {
  vi.mocked(getContentLinks).mockResolvedValue([
    sim,
    mebi,
    { ...mebi, id: 'third', title: 'extra' },
  ]);
  render(<LearnMoreSection outcomeId="FB.6.6.1" />);
  expect(await screen.findByText(sim.attribution!)).toBeVisible();
  expect(screen.getByTitle(sim.title)).toHaveAttribute('src', sim.embed_url);
  expect(screen.getByText(mebi.notes!)).toBeVisible();
  expect(screen.getByText(s.login)).toBeVisible();
  expect(screen.getAllByRole('article')).toHaveLength(2);
  expect(document.querySelectorAll('iframe')).toHaveLength(1);
  expect(screen.getByRole('link', { name: new RegExp(s.openSimulation) })).toHaveAttribute(
    'href',
    sim.url,
  );
  expect(screen.getByRole('link', { name: new RegExp(s.openResource) })).toHaveAttribute(
    'rel',
    'noopener noreferrer',
  );
});

it('removes the live frame when offline and restores it on reconnect', async () => {
  const connection = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true);
  vi.mocked(getContentLinks).mockResolvedValue([sim]);
  render(<LearnMoreSection outcomeId="FB.6.6.1" />);
  await screen.findByTitle(sim.title);
  connection.mockReturnValue(false);
  act(() => window.dispatchEvent(new Event('offline')));
  expect(screen.queryByTitle(sim.title)).toBeNull();
  expect(screen.getByText(s.offlineSimulation)).toBeVisible();
  expect(screen.getByText(sim.attribution!)).toBeVisible();
  connection.mockReturnValue(true);
  act(() => window.dispatchEvent(new Event('online')));
  expect(screen.getByTitle(sim.title)).toBeVisible();
});

it('omits the section when the catalog is empty', async () => {
  vi.mocked(getContentLinks).mockResolvedValue([]);
  await act(async () => {
    render(<LearnMoreSection outcomeId="MAT.6.1.2" />);
  });
  expect(screen.queryByRole('heading')).toBeNull();
});

it('embeds only a catalog video using the privacy-enhanced player', () => {
  const link: ContentLink = {
    ...mebi,
    kind: 'video_embed',
    embed_url: 'https://www.youtube-nocookie.com/embed/example',
  };
  const { rerender } = render(<LearnMoreCard link={link} online />);
  expect(screen.getByTitle(link.title)).toHaveAttribute('src', link.embed_url);
  rerender(<LearnMoreCard link={{ ...link, embed_url: mebi.url }} online />);
  expect(screen.queryByTitle(link.title)).toBeNull();
  expect(screen.getByRole('link')).toBeVisible();
});
