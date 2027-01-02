import { http, HttpResponse } from 'msw';
import { expect, it } from 'vitest';
import { server } from '../../../../test/msw/server';
import { recorded } from '../testing/events';
import { remote } from './remote';

const events = '*/api/matches/m1/events';

it('sends events and reads the answer', async () => {
  const request = { deviceId: 'phone', events: [recorded(1)] };
  let body: unknown;
  server.use(
    http.post(events, async ({ request: received }) => {
      body = await received.json();
      return HttpResponse.json({ status: 'out-of-order', expected: 1 });
    }),
  );
  expect(await remote.store('m1', request)).toEqual({ status: 'out-of-order', expected: 1 });
  expect(body).toEqual(request);
});

it('reads the match and takes the lock', async () => {
  const stored = { lockedBy: null, events: [recorded(1)] };
  server.use(
    http.get(events, () => HttpResponse.json(stored)),
    http.post('*/api/matches/m1/lock', () => HttpResponse.json({ status: 'taken' })),
  );
  expect(await remote.readMatch('m1')).toEqual(stored);
  const lock = await remote.takeLock('m1', { deviceId: 'phone', lastSequence: 1 });
  expect(lock).toEqual({ status: 'taken' });
});

it('throws what went wrong', async () => {
  server.use(http.get(events, () => new HttpResponse(null, { status: 401 })));
  await expect(remote.readMatch('m1')).rejects.toMatchObject({ kind: 'unauthorized' });
});
