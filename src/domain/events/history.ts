import { err, ok, type Result } from '../result';
import type { MatchEvent, MatchEventType, ScoredBall } from './events';

/** Events that only change how others are read, or who may score. */
type MetaEventType = 'delivery_corrected' | 'delivery_undone' | 'scoring_lock_transferred';
export type PlayEvent = MatchEvent<Exclude<MatchEventType, MetaEventType>>;

export interface UnknownTarget {
  eventId: string;
  reason: 'unknown-event';
}

const permanent: ReadonlySet<MatchEventType> = new Set([
  'match_started',
  'scoring_lock_transferred',
]);

type LiveEvents = Map<string, Exclude<MatchEvent, { type: 'delivery_undone' }>>;

/** Whether the event refers only to earlier events that can still be changed. */
function hasKnownTargets(live: LiveEvents, event: MatchEvent) {
  if (event.type === 'delivery_undone') {
    const target = live.get(event.payload.eventId);
    return target !== undefined && !permanent.has(target.type);
  }
  if (event.type !== 'delivery_corrected') return true;
  return event.payload.corrections.every(
    ({ eventId }) => live.get(eventId)?.type === 'delivery_recorded',
  );
}

function applyCorrection(event: PlayEvent, corrected: ReadonlyMap<string, ScoredBall>): PlayEvent {
  const ball = corrected.get(event.id);
  return event.type === 'delivery_recorded' && ball ? { ...event, payload: ball } : event;
}

/** What happened in the match once undo and corrections are taken into account. */
export function resolveHistory(events: readonly MatchEvent[]): Result<PlayEvent[], UnknownTarget> {
  const live: LiveEvents = new Map();
  for (const event of events) {
    if (!hasKnownTargets(live, event)) return err({ eventId: event.id, reason: 'unknown-event' });
    if (event.type === 'delivery_undone') live.delete(event.payload.eventId);
    else live.set(event.id, event);
  }

  const corrected = new Map<string, ScoredBall>();
  const played: PlayEvent[] = [];
  for (const event of live.values()) {
    if (event.type === 'delivery_corrected') {
      for (const { eventId, ball } of event.payload.corrections) corrected.set(eventId, ball);
    } else if (event.type !== 'scoring_lock_transferred') {
      played.push(event);
    }
  }
  return ok(played.map((event) => applyCorrection(event, corrected)));
}
