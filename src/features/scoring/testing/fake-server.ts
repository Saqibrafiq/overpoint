import { AppError } from '@/shared/lib/errors';
import type { RecordedEvent } from '../schemas';
import type { Remote } from '../sync/remote';

type Fault = 'request-lost' | 'answer-lost' | null;

/** Follows the rules of the database: one device, in order, and never twice. */
export function createFakeServer(nextFault: () => Fault = () => null) {
  const events: RecordedEvent[] = [];
  let holder: string | null = null;

  function overNetwork<Answer>(answer: () => Answer): Promise<Answer> {
    const fault = nextFault();
    const lost = new AppError('network', 'network', { retryable: true });
    if (fault === 'request-lost') return Promise.reject(lost);
    const value = answer();
    return fault === 'answer-lost' ? Promise.reject(lost) : Promise.resolve(value);
  }

  const remote: Remote = {
    store: (_match, request) =>
      overNetwork(() => {
        if (request.deviceId !== holder) return { status: 'lock-lost' };
        const known = new Set(events.map(({ event }) => event.id));
        const added = request.events.filter(({ event }) => !known.has(event.id));
        const expected = events.length + 1;
        if (added[0] && added[0].event.sequence !== expected) {
          return { status: 'out-of-order', expected };
        }
        events.push(...added);
        return { status: 'stored' };
      }),
    readMatch: () => overNetwork(() => ({ lockedBy: holder, events: [...events] })),
    takeLock: (_match, { deviceId, lastSequence }) =>
      overNetwork(() => {
        if (lastSequence !== events.length) return { status: 'behind' };
        holder = deviceId;
        return { status: 'taken' };
      }),
  };
  return { ...remote, events };
}
