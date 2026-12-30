import { expect, it } from 'vitest';
import { toApiResponse } from './api-response';
import { AppError } from './errors';

it('answers with data that is never cached', async () => {
  const response = await toApiResponse('test', () => Promise.resolve({ runs: 4 }));
  expect(response.status).toBe(200);
  expect(response.headers.get('Cache-Control')).toBe('private, no-store');
  expect(await response.json()).toEqual({ runs: 4 });
});

it.each([
  [401, new AppError('unauthorized', 'signInFirst')],
  [403, new AppError('forbidden', 'notAllowed')],
  [503, new AppError('unavailable', 'unavailable')],
  [500, new Error('secret details')],
])('answers with status %i and no details', async (status, error) => {
  const response = await toApiResponse('test', () => Promise.reject(error));
  expect(response.status).toBe(status);
  expect(await response.json()).toBeNull();
});
