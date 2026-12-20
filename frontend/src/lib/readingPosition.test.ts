import { expect, it } from 'vitest';
import { readPosition, writePosition } from './readingPosition';

it('restores the saved page for one package version and clears it when practice begins', () => {
  writePosition('lesson:a:1', 3);
  expect(readPosition('lesson:a:1')).toBe(3);
  expect(readPosition('lesson:b:1')).toBe(0);
  expect(readPosition('lesson:a:2')).toBe(0);
  writePosition('lesson:a:1', 0);
  expect(readPosition('lesson:a:1')).toBe(0);
});
