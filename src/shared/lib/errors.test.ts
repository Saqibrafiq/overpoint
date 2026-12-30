import { describe, expect, it } from 'vitest';
import { AppError, toAppError } from './errors';

describe('toAppError', () => {
  it('keeps an AppError as it is', () => {
    const error = new AppError('worker', 'worker');

    expect(toAppError(error)).toBe(error);
  });

  it.each([new Error('boom'), 'a string', undefined])('treats %s as unexpected', (thrown) => {
    const error = toAppError(thrown);

    expect(error.kind).toBe('unexpected');
    expect(error.cause).toBe(thrown);
  });
});
