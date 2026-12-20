import { strings } from './strings';

export interface MathLabItem {
  id: string;
  file: string;
  step?: number;
  title: string;
  theme: string;
  grade: string;
  outcomeIds: string[];
  summary: string;
  offline: boolean;
}

const m = strings.pages.studentLab.mathLabs;

export const MATHLAB_WORKSHOPS: MathLabItem[] = [
  {
    id: 'mat-6-1-1',
    file: 'tema1-sayilar.html',
    step: 1,
    title: m.workshops['mat-6-1-1'].title,
    theme: m.workshops['mat-6-1-1'].theme,
    grade: m.workshops['mat-6-1-1'].grade,
    outcomeIds: ['MAT.6.1.1'],
    summary: m.workshops['mat-6-1-1'].summary,
    offline: true,
  },
  {
    id: 'mat-6-1-2',
    file: 'tema1-sayilar.html',
    step: 2,
    title: m.workshops['mat-6-1-2'].title,
    theme: m.workshops['mat-6-1-2'].theme,
    grade: m.workshops['mat-6-1-2'].grade,
    outcomeIds: ['MAT.6.1.2'],
    summary: m.workshops['mat-6-1-2'].summary,
    offline: true,
  },
  {
    id: 'mat-6-1-3',
    file: 'tema1-sayilar.html',
    step: 3,
    title: m.workshops['mat-6-1-3'].title,
    theme: m.workshops['mat-6-1-3'].theme,
    grade: m.workshops['mat-6-1-3'].grade,
    outcomeIds: ['MAT.6.1.3'],
    summary: m.workshops['mat-6-1-3'].summary,
    offline: true,
  },
  {
    id: 'mat-6-1-4',
    file: 'tema1-sayilar.html',
    step: 4,
    title: m.workshops['mat-6-1-4'].title,
    theme: m.workshops['mat-6-1-4'].theme,
    grade: m.workshops['mat-6-1-4'].grade,
    outcomeIds: ['MAT.6.1.4'],
    summary: m.workshops['mat-6-1-4'].summary,
    offline: true,
  },
];

export const MATHLAB_THEMES: MathLabItem[] = [
  {
    id: 'tema1',
    file: 'tema1-sayilar.html',
    title: m.themes.tema1.title,
    theme: m.themes.tema1.theme,
    grade: m.themes.tema1.grade,
    outcomeIds: ['MAT.6.1.1', 'MAT.6.1.2', 'MAT.6.1.3', 'MAT.6.1.4'],
    summary: m.themes.tema1.summary,
    offline: true,
  },
  {
    id: 'tema2',
    file: 'tema2-cebir.html',
    title: m.themes.tema2.title,
    theme: m.themes.tema2.theme,
    grade: m.themes.tema2.grade,
    outcomeIds: [],
    summary: m.themes.tema2.summary,
    offline: false,
  },
  {
    id: 'tema3',
    file: 'tema3-geometrik-sekiller.html',
    title: m.themes.tema3.title,
    theme: m.themes.tema3.theme,
    grade: m.themes.tema3.grade,
    outcomeIds: [],
    summary: m.themes.tema3.summary,
    offline: false,
  },
  {
    id: 'tema4',
    file: 'tema4-geometrik-nicelikler.html',
    title: m.themes.tema4.title,
    theme: m.themes.tema4.theme,
    grade: m.themes.tema4.grade,
    outcomeIds: [],
    summary: m.themes.tema4.summary,
    offline: false,
  },
  {
    id: 'tema5',
    file: 'tema5-istatistik.html',
    title: m.themes.tema5.title,
    theme: m.themes.tema5.theme,
    grade: m.themes.tema5.grade,
    outcomeIds: [],
    summary: m.themes.tema5.summary,
    offline: false,
  },
];

const MATLAB_FILE_PATTERN = /^tema[1-5]-[a-z-]+\.html$/;

/** Yalnızca doğrulanmış yerel MatLab dosyaları için gömme URL'si üretir. */
export function matlabEmbedUrl(file: string, step?: number): string | null {
  if (!MATLAB_FILE_PATTERN.test(file)) return null;
  if (step === undefined) return `/matlab/${file}`;
  if (!Number.isInteger(step) || step < 0 || step > 9) return null;
  return `/matlab/${file}?step=${step}`;
}

export function matlabForOutcome(outcomeId: string): MathLabItem[] {
  return MATHLAB_WORKSHOPS.filter((item) => item.outcomeIds.includes(outcomeId));
}

export function findMathLabTheme(id?: string | null): MathLabItem | undefined {
  if (!id) return undefined;
  return MATHLAB_THEMES.find((item) => item.id === id);
}
