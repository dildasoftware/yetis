import type { ContentLink } from '../api/types';

export const simulation: ContentLink = {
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
