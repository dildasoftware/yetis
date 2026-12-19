// Durum → etiket + biçim eşlemesi. Renk tek başına bilgi taşımaz (AGENTS.md 7.9):
// her durumun bir şekli (shape) ve bir sözü (label) vardır; ton (tone) yalnız rengi seçer.
import type { ProgressState, Verdict } from '../api/types';
import { strings } from './strings';

export type StatusShape =
  'dashed' | 'half' | 'filled' | 'thick' | 'hatched' | 'seal' | 'lens' | 'slash';
export type StatusTone = 'neutral' | 'progress' | 'done' | 'stuck' | 'guidance';
export type StatusKind = ProgressState | 'guidance' | Verdict;

export interface StatusStyle {
  label: string;
  shape: StatusShape;
  tone: StatusTone;
  /** Şeklin içindeki işaret; ekran okuyucu bunu değil label'ı okur. */
  mark: '' | '✓' | '!' | '?' | '×';
}

const progress = strings.status.progress;
const verdict = strings.status.verdict;

export const STATUS: Record<StatusKind, StatusStyle> = {
  not_started: { label: progress.not_started, shape: 'dashed', tone: 'neutral', mark: '' },
  in_progress: { label: progress.in_progress, shape: 'half', tone: 'progress', mark: '' },
  done: { label: progress.done, shape: 'filled', tone: 'done', mark: '✓' },
  stuck: { label: progress.stuck, shape: 'thick', tone: 'stuck', mark: '!' },
  guidance: { label: progress.guidance, shape: 'hatched', tone: 'guidance', mark: '' },
  PASS: { label: verdict.PASS, shape: 'seal', tone: 'done', mark: '✓' },
  REVIEW: { label: verdict.REVIEW, shape: 'lens', tone: 'stuck', mark: '?' },
  REJECT: { label: verdict.REJECT, shape: 'slash', tone: 'neutral', mark: '×' },
};

export function statusStyle(kind: StatusKind): StatusStyle {
  return STATUS[kind];
}
