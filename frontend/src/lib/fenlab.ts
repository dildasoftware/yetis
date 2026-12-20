import { strings } from './strings';

export interface FenLabExperiment {
  id: 'heat' | 'circuit' | 'density' | 'pressure' | 'force' | 'solar';
  file: string;
  title: string;
  grade: string;
  outcomeIds: string[];
  summary: string;
}

const expStrings = strings.pages.studentLab.experiments;

export const FENLAB_EXPERIMENTS: FenLabExperiment[] = [
  {
    id: 'heat',
    file: 'deney1-isi.html',
    title: expStrings.heat.title,
    grade: expStrings.heat.grade,
    outcomeIds: ['FB.6.5.2'],
    summary: expStrings.heat.summary,
  },
  {
    id: 'circuit',
    file: 'deney2-elektrik.html',
    title: expStrings.circuit.title,
    grade: expStrings.circuit.grade,
    outcomeIds: ['FB.6.6.1', 'FB.6.6.2', 'FB.6.6.3'],
    summary: expStrings.circuit.summary,
  },
  {
    id: 'density',
    file: 'deney3-yogunluk.html',
    title: expStrings.density.title,
    grade: expStrings.density.grade,
    outcomeIds: ['FB.6.5.3', 'FB.6.5.4', 'FB.6.5.5', 'FB.6.5.6'],
    summary: expStrings.density.summary,
  },
  {
    id: 'pressure',
    file: 'deney4-basinc.html',
    title: expStrings.pressure.title,
    grade: expStrings.pressure.grade,
    outcomeIds: [],
    summary: expStrings.pressure.summary,
  },
  {
    id: 'force',
    file: 'deney5-kuvvet.html',
    title: expStrings.force.title,
    grade: expStrings.force.grade,
    outcomeIds: [],
    summary: expStrings.force.summary,
  },
  {
    id: 'solar',
    file: 'deney6-gunes-sistemi.html',
    title: expStrings.solar.title,
    grade: expStrings.solar.grade,
    outcomeIds: [],
    summary: expStrings.solar.summary,
  },
];

const FENLAB_FILE_PATTERN = /^deney[1-6]-[a-z-]+\.html$/;

/** Yalnızca doğrulanmış yerel FenLab deney dosyaları için gömme URL'si üretir. */
export function fenlabEmbedUrl(file: string): string | null {
  if (!FENLAB_FILE_PATTERN.test(file)) return null;
  return `/fenlab/${file}`;
}

export function findFenLabExperiment(id?: string | null): FenLabExperiment | undefined {
  if (!id) return undefined;
  return FENLAB_EXPERIMENTS.find((exp) => exp.id === id);
}

export function fenlabForOutcome(outcomeId: string): FenLabExperiment[] {
  return FENLAB_EXPERIMENTS.filter((exp) => exp.outcomeIds.includes(outcomeId));
}
