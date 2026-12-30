import { areValidRules } from '../match/club-rules';
import { decideMatch } from '../match/match';
import { err, ok, type Result } from '../result';
import type { MatchEvent } from './events';
import { type PlayEvent, resolveHistory } from './history';
import { applyPlay } from './play';
import type { MatchOutcome, MatchState } from './state';
import type { PlayError } from './update';

export type FoldProblem =
  | PlayError
  | 'match-not-started'
  | 'match-already-started'
  | 'match-complete'
  | 'invalid-rules'
  | 'invalid-lineups'
  | 'unknown-event';

/** The event that doesn't fit. After a correction this can be a later ball. */
export interface FoldError {
  eventId: string;
  reason: FoldProblem;
}

function hasValidLineups({ lineups, rules }: MatchEvent<'match_started'>['payload']) {
  const teams = [lineups.home, lineups.away];
  const players = teams.flat();
  return (
    teams.every(({ length }) => length >= 2 && length <= rules.playersPerSide) &&
    new Set(players).size === players.length
  );
}

function startMatch({ payload }: MatchEvent<'match_started'>): Result<MatchState, FoldProblem> {
  if (!areValidRules(payload.rules)) return err('invalid-rules');
  if (!hasValidLineups(payload)) return err('invalid-lineups');
  return ok({
    ...payload,
    events: [],
    innings: [],
    revisedTarget: null,
    penaltiesBefore: { home: 0, away: 0 },
    outcome: null,
  });
}

function decide({ innings }: MatchState): MatchOutcome | null {
  const [first, second] = innings;
  if (!first || !second) return null;
  const result = decideMatch({
    first: { team: first.batting, innings: first.state },
    second: { team: second.batting, innings: second.state },
  });
  return result.type === 'undecided' ? null : result;
}

function step(match: MatchState | null, event: PlayEvent): Result<MatchState, FoldProblem> {
  if (event.type === 'match_started') {
    return match ? err('match-already-started') : startMatch(event);
  }
  if (!match) return err('match-not-started');
  if (match.outcome) return err('match-complete');
  const next = applyPlay(match, event);
  if (!next.ok) return next;
  return ok({ ...next.value, outcome: next.value.outcome ?? decide(next.value) });
}

/**
 * Works out the state of a match from its events, in order. The same events always give the same
 * state, on the scorer's phone, for viewers and on the server. Null means there are no events yet.
 */
export function foldEvents(events: readonly MatchEvent[]): Result<MatchState | null, FoldError> {
  const history = resolveHistory(events);
  if (!history.ok) return history;

  let match: MatchState | null = null;
  for (const event of history.value) {
    const next = step(match, event);
    if (!next.ok) return err({ eventId: event.id, reason: next.error });
    match = next.value;
  }
  return ok(match && { ...match, events });
}
