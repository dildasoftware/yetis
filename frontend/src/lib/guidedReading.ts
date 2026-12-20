import { strings } from './strings';

// Plain-text headings also remain readable in older clients and A4 prints.
const { easy, example } = strings.guided;
export function readingSections(text: string) {
  const parts = { normal: '', easy: '', example: '' };
  let section: keyof typeof parts = 'normal';
  for (const line of text.split(/\r?\n/)) {
    if (line.trim() === easy) section = 'easy';
    else if (line.trim() === example) section = 'example';
    else parts[section] += line + '\n';
  }
  return { normal: parts.normal.trim(), easy: parts.easy.trim(), example: parts.example.trim() };
}
export function addReadingHeadings(text: string) {
  const lines = text.split(/\r?\n/).map((line) => line.trim());
  const missing = [easy, example].filter((title) => !lines.includes(title));
  return [text, ...missing].join('\n\n');
}
