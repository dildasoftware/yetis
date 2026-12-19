import { afterEach, describe, expect, it, vi } from 'vitest';
import aiUnavailable from '@contracts/error_ai_unavailable.json';
import { ApiError, getHealth, NETWORK_ERROR, postNote } from './client';

function respond(status: number, body: unknown) {
  return vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    }),
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('client', () => {
  it('turns the error envelope into ApiError(code, message)', async () => {
    vi.stubGlobal('fetch', respond(503, aiUnavailable));
    const error = await getHealth().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'AI_UNAVAILABLE',
      message: aiUnavailable.error.message,
      status: 503,
    });
  });

  it('falls back to an HTTP code when the body has no envelope', async () => {
    vi.stubGlobal('fetch', respond(500, { detail: 'boom' }));
    await expect(getHealth()).rejects.toMatchObject({ code: 'HTTP_500', status: 500 });
  });

  it('reports a network failure as NETWORK_ERROR', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(getHealth()).rejects.toMatchObject({ code: NETWORK_ERROR });
  });

  it('sends JSON bodies under /api/v1', async () => {
    const fetchMock = respond(200, { ok: true });
    vi.stubGlobal('fetch', fetchMock);
    await postNote({ slot_id: 'MON-2-6A', date: '2026-12-14', text: 'Bölünebilme' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/notes');
    expect(init).toMatchObject({ method: 'POST' });
    expect(JSON.parse(init.body)).toMatchObject({ slot_id: 'MON-2-6A' });
  });
});
