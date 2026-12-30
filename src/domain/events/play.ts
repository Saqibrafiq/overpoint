import { closeInnings } from '../innings/innings';
import { ok } from '../result';
import type { EventPayloads, MatchEvent } from './events';
import type { PlayEvent } from './history';
import { recordDelivery, retireBatter, startNextInnings } from './innings-events';
import { awardPenalty, reduceOvers, replacePlayer } from './match-events';
import type { MatchState } from './state';
import { type Outcome, play } from './update';

type PlayType = Exclude<PlayEvent['type'], 'match_started'>;

const handlers: {
  [T in PlayType]: (match: MatchState, payload: EventPayloads[T], eventId: string) => Outcome;
} = {
  innings_started: startNextInnings,
  delivery_recorded: recordDelivery,
  batter_retired: retireBatter,
  player_replaced: replacePlayer,
  penalty_runs: awardPenalty,
  overs_reduced: reduceOvers,
  innings_ended: (match, { reason }) => play(match, ({ state }) => ok(closeInnings(state, reason))),
  match_ended: (match, { winner }) =>
    ok({ ...match, outcome: winner ? { type: 'awarded', winner } : { type: 'no-result' } }),
};

/** Applies one event to the match it belongs to. */
export function applyPlay<T extends PlayType>(match: MatchState, event: MatchEvent<T>): Outcome {
  return handlers[event.type](match, event.payload, event.id);
}
