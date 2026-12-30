import { AppError } from '@/shared/lib/errors';
import { mergeLogs } from '../domain/merge-logs';
import { batchSize, type MatchLog } from '../schemas';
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

/** Whether another phone scores this match, or went on without balls that are only here. */
export async function isScoredElsewhere(
  { log, deviceId }: SyncParts,
  matchId: string,
  { lockedBy, events }: MatchLog,
) {
  if (lockedBy !== null && lockedBy !== deviceId) return true;
  return mergeLogs(await log.readAll(matchId), events).setAside.length > 0;
}

interface ClaimOptions {
  /** Takes over from another phone, because the scorer asked for it. */
  isForced: boolean;
}

/**
 * Makes this phone the one that scores (FR-SC-12). It gets all events first. Returns how many
 * balls of its own it had to set aside, because another phone went on without them.
 */
export async function claimMatch(
  parts: SyncParts,
  matchId: string,
  { isForced }: ClaimOptions,
): Promise<number | 'held'> {
  const { log, remote, deviceId } = parts;
  let setAside = 0;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const match = await remote.readMatch(matchId);
    if (!isForced && (await isScoredElsewhere(parts, matchId, match))) return 'held';
    setAside += await log.adopt(matchId, match.events);
    const request = { deviceId, lastSequence: match.events.length };
    if ((await remote.takeLock(matchId, request)).status === 'taken') return setAside;
  }
  // The other phone is scoring right now, and faster than this one can follow.
  throw new AppError('sync', 'sync', { retryable: true });
}

/** Sends what waits. A match that nobody scores yet, possibly started offline, becomes ours. */
export async function keepInSync(parts: SyncParts, matchId: string) {
  if ((await syncMatch(parts, matchId)) === 'saved') return 'saved';
  if ((await claimMatch(parts, matchId, { isForced: false })) === 'held') return 'lock-lost';
  return syncMatch(parts, matchId);
}
