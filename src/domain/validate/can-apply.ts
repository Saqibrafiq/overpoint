import type { MatchEvent } from '../events/events';
import { foldEvents, type FoldProblem } from '../events/fold';
import type { MatchState } from '../events/state';
import { currentInnings } from '../events/update';
import { type BowlingError, checkBowler, checkReliefBowler } from '../innings/bowling';
import { err, ok, type Result } from '../result';

type EventProblem = FoldProblem | BowlingError | 'out-of-order' | 'duplicate-event';

export interface EventError {
  /** The event that would not fit: the new one, or a later ball that a correction affects. */
  eventId: string;
  reason: EventProblem;
}

function checkOrder(events: readonly MatchEvent[], { id, sequence }: MatchEvent) {
  if (events.some((event) => event.id === id)) return 'duplicate-event';
  return sequence === (events.at(-1)?.sequence ?? 0) + 1 ? null : 'out-of-order';
}

/**
 * Bowlers are checked only when a ball is new. A correction may show that someone did bowl too
 * many overs, and the scorecard should then say so.
 */
function checkBowling(match: MatchState, event: MatchEvent): BowlingError | null {
  const innings = currentInnings(match);
  if (!innings) return null;
  const { state, batting } = innings;
  if (event.type === 'delivery_recorded') return checkBowler(state, event.payload.delivery.bowler);
  if (event.type !== 'player_replaced') return null;

  const { team, player, replacement } = event.payload;
  const isRelief = team !== batting && state.currentOver.bowlers.at(-1) === player;
  return isRelief ? checkReliefBowler(state, replacement) : null;
}

/**
 * Checks a new event against the match so far and returns the match with it. Runs on the
 * scorer's device before an event is saved, and on the server before it is stored.
 */
export function canApply(
  match: MatchState | null,
  event: MatchEvent,
): Result<MatchState, EventError> {
  const refuse = (reason: EventProblem) => err({ eventId: event.id, reason });
  const events = match?.events ?? [];
  const misplaced = checkOrder(events, event);
  if (misplaced) return refuse(misplaced);

  const next = foldEvents([...events, event]);
  if (!next.ok) return next;
  if (!next.value) return refuse('match-not-started');
  const bowling = match && checkBowling(match, event);
  return bowling ? refuse(bowling) : ok(next.value);
}
