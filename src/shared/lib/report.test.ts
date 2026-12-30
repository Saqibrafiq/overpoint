import * as Sentry from '@sentry/nextjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppError } from './errors';
import { reportError } from './report';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn(), isEnabled: vi.fn() }));

const capture = vi.mocked(Sentry.captureException);

describe('reportError', () => {
  beforeEach(() => {
    capture.mockClear();
    vi.mocked(Sentry.isEnabled).mockReturnValue(true);
  });

  it('sends unexpected errors with context and returns the reference stored with them', () => {
    const error = Object.assign(new Error('boom'), { digest: '42' });

    const reference = reportError(error, { feature: 'replay', matchId: 'm1' });

    expect(reference).toMatch(/^[0-9a-f]{4}-[0-9a-f]{4}$/);
    expect(capture).toHaveBeenCalledExactlyOnceWith(error, {
      tags: { feature: 'replay', matchId: 'm1', kind: 'unexpected', reference, digest: '42' },
    });
  });

  it('sends the original cause of an AppError, with its context', () => {
    const cause = new Error('wasm');

    reportError(new AppError('worker', 'worker', { cause, context: { modelVersion: '1' } }));

    expect(capture).toHaveBeenCalledExactlyOnceWith(cause, {
      tags: expect.objectContaining({ kind: 'worker', modelVersion: '1' }) as unknown,
    });
  });

  it.each(['validation', 'not-found', 'rate-limited'] as const)('does not send %s', (kind) => {
    expect(reportError(new AppError(kind, 'unexpected'))).toBeUndefined();
    expect(capture).not.toHaveBeenCalled();
  });

  it('gives no reference when Sentry is off, because nobody could look it up', () => {
    vi.mocked(Sentry.isEnabled).mockReturnValue(false);

    expect(reportError(new Error('boom'))).toBeUndefined();
    expect(capture).not.toHaveBeenCalled();
  });
});
