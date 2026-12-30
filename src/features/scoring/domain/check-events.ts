import { type FoldError, foldEvents } from '@/domain/events/fold';
import type { EventPayloads, MatchEvent } from '@/domain/events/events';
import type { MatchState } from '@/domain/events/state';
import { canApply, type EventError } from '@/domain/validate/can-apply';
import { ok, type Result } from '@/domain/result';

/** Adds new events to those of a match, if every one of them is possible. */
export function addEvents(
  stored: readonly MatchEvent[],
  added: readonly MatchEvent[],
): Result<MatchState | null, EventError | FoldError> {
  let match = foldEvents(stored);
  for (const event of added) {
    if (!match.ok) return match;
    const next = canApply(match.value, event);
    if (!next.ok) return next;
    match = ok(next.value);
  }
  return match;
}

export function statusOf(match: MatchState | null) {
  if (!match) return 'scheduled';
  if (!match.outcome) return 'live';
  return match.outcome.type === 'no-result' ? 'abandoned' : 'completed';
}

/** As the database has it. Comparing it is all the checking it needs. */
interface Setup {
  rules: unknown;
  toss: unknown;
  lineups: EventPayloads['match_started']['lineups'];
}

/** The database returns the details in another order. */
const sorted = (value: unknown) =>
  JSON.stringify(Object.entries(value ?? {}).toSorted(([a], [b]) => a.localeCompare(b)));

/** Whether a match starts with the rules, the toss and the players it was set up with. */
export function fitsSetup(started: EventPayloads['match_started'], setup: Setup) {
  return (
    sorted(started.toss) === sorted(setup.toss) &&
    sorted(started.rules) === sorted(setup.rules) &&
    sorted(started.lineups) === sorted(setup.lineups)
  );
}
