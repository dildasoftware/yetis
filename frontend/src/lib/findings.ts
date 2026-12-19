// Kalite kapısı bulgularını metinde bulmak ve "Öneriyi uygula" için kurallar. Yapay zekâ yok.
import type { CheckId, Package, Question } from '../api/types';

export interface FindingRef {
  key: string;
  check: CheckId;
  message: string;
  evidence: string;
}

export interface Range {
  start: number;
  end: number;
  finding: FindingRef;
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Büyük/küçük harf ve boşluk farkını yok sayan arama (AGENTS 7.4 ile aynı kural). */
function evidencePattern(evidence: string) {
  const words = evidence.trim().split(/\s+/).filter(Boolean).map(escapeRegExp);
  return words.length ? new RegExp(words.join('\\s+'), 'giu') : null;
}

export function listFindings(pkg: Package): FindingRef[] {
  return (pkg.quality?.checks ?? []).flatMap((check) =>
    check.findings.map((finding, index) => ({
      key: `${check.id}-${index}`,
      check: check.id,
      message: finding.message,
      evidence: finding.evidence,
    })),
  );
}

/** Metindeki bütün geçişler; çakışan aralıklardan önce başlayan kalır. */
export function findRanges(text: string, findings: FindingRef[]): Range[] {
  const ranges: Range[] = [];
  for (const finding of findings) {
    const pattern = evidencePattern(finding.evidence);
    if (!pattern) continue;
    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      ranges.push({ start, end: start + match[0].length, finding });
    }
  }
  ranges.sort((a, b) => a.start - b.start || b.end - a.end);
  return ranges.filter((range, index) => index === 0 || range.start >= ranges[index - 1].end);
}

export function occursIn(pkg: Package, evidence: string): boolean {
  const pattern = evidencePattern(evidence);
  if (!pattern) return false;
  const texts = [pkg.summary, ...pkg.questions.flatMap((q) => [q.text, ...q.choices])];
  return texts.some((text) => new RegExp(pattern.source, pattern.flags).test(text));
}

/**
 * ANSWER bulgusu: kanıtı seçeneklerinde taşıyan soruyu ve bulgu mesajında adı geçen
 * başka bir seçeneği bulur. Sözleşmede ayrı bir "önerilen anahtar" alanı yok; mesajdan okunur.
 */
export function suggestAnswer(
  questions: Question[],
  finding: FindingRef,
): { questionIndex: number; answerIndex: number } | null {
  const evidence = finding.evidence.trim();
  for (const [questionIndex, question] of questions.entries()) {
    if (!question.choices.some((choice) => choice.trim() === evidence)) continue;
    const answerIndex = question.choices.findIndex(
      (choice) => choice.trim() !== evidence && finding.message.includes(choice.trim()),
    );
    if (answerIndex >= 0 && answerIndex !== question.answer_index) {
      return { questionIndex, answerIndex };
    }
  }
  return null;
}

/** Metinleri ekrandaki sırayla gezer; her bulgunun ilk geçtiği metnin anahtarını döner. */
export function firstAnchors(texts: [string, string][], findings: FindingRef[]) {
  const anchors = new Map<string, Set<string>>();
  const seen = new Set<string>();
  for (const [id, text] of texts) {
    const set = new Set<string>();
    for (const range of findRanges(text, findings)) {
      if (seen.has(range.finding.key)) continue;
      seen.add(range.finding.key);
      set.add(range.finding.key);
    }
    anchors.set(id, set);
  }
  return anchors;
}
