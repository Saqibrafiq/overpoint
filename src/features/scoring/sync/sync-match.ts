import { AppError } from '@/shared/lib/errors';
import { batchSize } from '../schemas';
import type { EventLog } from './event-log';
import type { Remote } from './remote';

export interface SyncParts {
  log: EventLog;
  remote: Remote;
  deviceId: string;
}

/**
 * Sends everything that waits on this phone, in order (FR-OF-03). Stopping halfway does no harm:
 * the server skips what it already has.
 */
export async function syncMatch(
  { log, remote, deviceId }: SyncParts,
  matchId: string,
): Promise<'saved' | 'lock-lost'> {
  let isSendingAgain = false;
  for (;;) {
    const events = await log.readUnsent(matchId, batchSize);
    const [first] = events;
    if (!first) return 'saved';

    const answer = await remote.store(matchId, { deviceId, events });
    if (answer.status === 'stored') {
      await log.markSent(events);
      isSendingAgain = false;
      continue;
    }
    // The server has other events in this place, so another phone scored in the meantime.
    if (answer.status === 'lock-lost' || answer.expected > first.event.sequence) return 'lock-lost';
    if (isSendingAgain) throw new AppError('sync', 'sync');
    // The server lost events, for example because a backup was restored. This phone has them.
    await log.markUnsent(matchId, answer.expected);
    isSendingAgain = true;
  }
}

const maxAttempts = 3;

/**
 * Makes this phone the one that scores (FR-SC-12). It gets all events first. Returns how many
 * balls of its own it had to set aside, because another phone went on without them.
 */
export async function takeOver({ log, remote, deviceId }: SyncParts, matchId: string) {
  let setAside = 0;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const events = await remote.readEvents(matchId);
    setAside += await log.adopt(matchId, events);
    const { status } = await remote.takeLock(matchId, { deviceId, lastSequence: events.length });
    if (status === 'taken') return setAside;
  }
  // The other phone is scoring right now, and faster than this one can follow.
  throw new AppError('sync', 'sync', { retryable: true });
}
