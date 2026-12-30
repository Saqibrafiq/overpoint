// @vitest-environment node
import { delay, http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { server } from '../../../test/msw/server';
import { fetchJson } from './fetch';

const url = 'https://overpoint.test/data/match.json';
const schema = z.object({ id: z.string() });

/** Answers with each response in turn, repeating the last one. Returns the number of requests. */
function respondWith(...responses: (() => Response)[]) {
  let requests = 0;
  server.use(
    http.get(url, () => {
      const respond = responses[Math.min(requests, responses.length - 1)];
      requests += 1;
      return respond?.();
    }),
  );
  return () => requests;
}

const success = () => HttpResponse.json({ id: 'm1' });
const status = (code: number) => () => new HttpResponse(null, { status: code });

describe('fetchJson', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout'], shouldAdvanceTime: true, advanceTimeDelta: 200 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('returns validated data', async () => {
    respondWith(success);

    await expect(fetchJson(url, schema)).resolves.toEqual({ ok: true, value: { id: 'm1' } });
  });

  it('retries a failing server and recovers', async () => {
    const requests = respondWith(status(503), () => HttpResponse.error(), success);

    await expect(fetchJson(url, schema)).resolves.toMatchObject({ ok: true });
    expect(requests()).toBe(3);
  });

  it('gives up after three retries', async () => {
    const requests = respondWith(() => HttpResponse.error());

    await expect(fetchJson(url, schema)).resolves.toMatchObject({ error: { kind: 'network' } });
    expect(requests()).toBe(4);
  });

  it.each([
    [404, 'not-found'],
    [429, 'rate-limited'],
    [400, 'validation'],
    [401, 'unauthorized'],
    [403, 'forbidden'],
    [418, 'unexpected'],
  ])('maps status %i to %s without retrying', async (code, kind) => {
    const requests = respondWith(status(code));

    await expect(fetchJson(url, schema)).resolves.toMatchObject({ ok: false, error: { kind } });
    expect(requests()).toBe(1);
  });

  it.each([
    ['the wrong shape', () => HttpResponse.json({ id: 1 })],
    ['broken JSON', () => new HttpResponse('{')],
  ])('rejects %s without retrying', async (_name, respond) => {
    const requests = respondWith(respond);

    await expect(fetchJson(url, schema)).resolves.toMatchObject({ error: { kind: 'unexpected' } });
    expect(requests()).toBe(1);
  });

  it('times out', async () => {
    server.use(
      http.get(url, async () => {
        await delay('infinite');
      }),
    );

    await expect(fetchJson(url, schema, { timeoutMs: 20, retries: 0 })).resolves.toMatchObject({
      error: { kind: 'network' },
    });
  });

  it('stops retrying once the caller aborts', async () => {
    const controller = new AbortController();
    const requests = respondWith(() => {
      controller.abort();
      return HttpResponse.error();
    });

    const result = await fetchJson(url, schema, { signal: controller.signal });

    expect(result.ok).toBe(false);
    expect(requests()).toBe(1);
  });
});
