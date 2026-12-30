import { foldEvents } from '@/domain/events/fold';
import type { MatchState } from '@/domain/events/state';
import { AppError, toAppError } from '@/shared/lib/errors';
import type { RecordedEvent } from '../schemas';
import { isScoredElsewhere, type SyncParts } from './sync-match';

export type OpenedMatch =
  | { phase: 'ready'; match: MatchState | null }
  | {
      /** Another phone scores. */
      phase: 'held';
      match: MatchState | null;
      savedAt: string | null;
      /** Balls that are only on this phone. */
      unsent: number;
    };

function toMatch(events: readonly RecordedEvent[]) {
  const match = foldEvents(events.map(({ event }) => event));
  if (match.ok) return match.value;
  throw new AppError('unexpected', 'unexpected', { cause: new Error(match.error.reason) });
}

/** Without a connection, the phone goes on with what it has. */
function onlyOffline(thrown: unknown) {
  const { kind } = toAppError(thrown);
  if (kind === 'network' || kind === 'unavailable') return null;
  throw thrown;
}

/** Loads a match to score it, with everything the server and this phone know. */
export async function openMatch(parts: SyncParts, matchId: string): Promise<OpenedMatch> {
  const { log, remote } = parts;
  const server = await remote.readMatch(matchId).catch(onlyOffline);
  if (server && (await isScoredElsewhere(parts, matchId, server))) {
    return {
      phase: 'held',
      match: toMatch(server.events),
      savedAt: server.events.at(-1)?.recordedAt ?? null,
      unsent: await log.countUnsent(matchId),
    };
  }
  if (server) await log.adopt(matchId, server.events);
  return { phase: 'ready', match: toMatch(await log.readAll(matchId)) };
}
