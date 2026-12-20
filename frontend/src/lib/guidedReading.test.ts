import { expect, it } from 'vitest';
import { addReadingHeadings, readingSections } from './guidedReading';

it('preserves earlier approved summaries and only displays supplied sections', () => {
  const text = 'Rakamları topla.';
  expect(readingSections(text)).toEqual({ normal: text, easy: '', example: '' });
  const headings = addReadingHeadings(text);
  expect(addReadingHeadings(headings)).toBe(headings);
  expect(readingSections(headings)).toEqual(readingSections(text));
  expect(readingSections('Özet\nKolay anlatım\nBir adım\nAlternatif örnek\nBir örnek')).toEqual({
    normal: 'Özet',
    easy: 'Bir adım',
    example: 'Bir örnek',
  });
});
