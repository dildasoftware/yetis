import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockRequest, resetMocks } from './mocks';
import type { MissedResponse, Package, ProgressResponse } from './types';

const PKG = 'PKG-2026-12-14-MON-2-6A';
const answer = (question_id: string, choice_index: number) =>
  mockRequest<ProgressResponse>('POST', '/progress', {
    student_id: 'S6A-01',
    package_id: PKG,
    question_id,
    choice_index,
    channel: 'app',
  });

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  resetMocks();
});

describe('mock server', () => {
  it('blocks the invalid fixture until its answer key is corrected', async () => {
    const generated = await mockRequest<Package>('POST', '/packages/generate', {});
    expect(generated.quality?.verdict).toBe('REJECT');
    await expect(
      mockRequest('POST', `/packages/${PKG}/approve`, { acknowledged_warnings: true }),
    ).rejects.toMatchObject({ status: 409 });
    const edited = structuredClone(generated);
    edited.questions[0].answer_index = 1;
    const fixed = await mockRequest<Package>('PUT', `/packages/${PKG}`, edited);
    expect(fixed).toMatchObject({ version: 2, quality: { verdict: 'PASS' } });
    await mockRequest('POST', `/packages/${PKG}/approve`, { acknowledged_warnings: false });
    const current = await mockRequest<Package>('GET', `/packages/${PKG}`);
    expect(current.status).toBe('approved');
  });

  it('gives a hint on the first wrong answer and steps on the second', async () => {
    const first = await answer('Q3', 1);
    expect(first).toMatchObject({ correct: false, steps: null });
    expect(first.hint).toBeTruthy();
    const second = await answer('Q3', 2);
    expect(second.hint).toBeNull();
    expect(second.steps?.length).toBeGreaterThan(0);
    expect(second.state).toBe('stuck');
  });

  it('keeps stuck ahead of done once every question is answered', async () => {
    await answer('Q3', 1);
    await answer('Q3', 2);
    await answer('Q1', 1);
    expect((await answer('Q2', 2)).state).toBe('stuck');
  });

  it('reports done once all three questions are solved', async () => {
    expect((await answer('Q1', 1)).state).toBe('in_progress');
    expect((await answer('Q2', 2)).state).toBe('in_progress');
    expect(await answer('Q3', 0)).toMatchObject({ correct: true, state: 'done' });
  });

  it('shows the generated package on the missed lessons list', async () => {
    const before = await mockRequest<MissedResponse>('GET', '/missed?class_id=6A&date=2026-12-14');
    expect(before.slots[0].package).toBeNull();
    const pkg = await mockRequest<Package>('POST', '/packages/generate', {});
    const after = await mockRequest<MissedResponse>('GET', '/missed?class_id=6A&date=2026-12-14');
    expect(after.slots[0].package).toEqual({ id: pkg.id, status: pkg.status, verdict: 'REJECT' });
  });

  it('uses the weekly plan after a saved note is cleared', async () => {
    const key = { slot_id: 'MON-2-6A', date: '2026-12-14' };
    const path = '/missed?class_id=6A&date=2026-12-14';
    await mockRequest('POST', '/notes', { ...key, text: 'Önceki ders notu' });
    expect((await mockRequest<MissedResponse>('GET', path)).slots[0].note?.text).toBe(
      'Önceki ders notu',
    );
    await mockRequest('DELETE', '/notes?slot_id=MON-2-6A&date=2026-12-14');
    expect((await mockRequest<MissedResponse>('GET', path)).slots[0].note).toBeNull();
    const pkg = await mockRequest<Package>('POST', '/packages/generate', key);
    expect(pkg.match).toMatchObject({ is_estimated: true, confidence: 'low', evidence_quote: '' });
  });

  it('answers NOT_FOUND for an unknown path', async () => {
    await expect(mockRequest('GET', '/nope')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
