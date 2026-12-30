import type { CreaseError } from '../innings/crease';
import type { InningsError } from '../innings/innings';
import type { InningsState } from '../innings/state';
import { err, ok, type Result } from '../result';
import type { ClubDeliveryError } from '../validate/club-delivery';
import type { Side } from './events';
import type { MatchInnings, MatchState } from './state';

export type PlayError =
  | InningsError
  | CreaseError
  | ClubDeliveryError
  | 'innings-in-progress'
  | 'innings-not-started'
  | 'wrong-team-batting'
  | 'player-already-playing'
  | 'nothing-to-replace'
  | 'invalid-overs'
  | 'invalid-target';

export type Outcome = Result<MatchState, PlayError>;

export const opponent = (side: Side): Side => (side === 'home' ? 'away' : 'home');

export function currentInnings({ innings }: MatchState) {
  const current = innings.at(-1);
  return current?.state.end === null ? current : undefined;
}

export function replaceInnings(match: MatchState, index: number, state: InningsState): MatchState {
  return {
    ...match,
    innings: match.innings.map((innings, at) => (at === index ? { ...innings, state } : innings)),
  };
}

export const updateCurrent = (match: MatchState, state: InningsState) =>
  replaceInnings(match, match.innings.length - 1, state);

/** Changes the innings in progress, or fails if there is none. */
export function play(
  match: MatchState,
  change: (innings: MatchInnings) => Result<InningsState, PlayError>,
): Outcome {
  const current = currentInnings(match);
  if (!current) return err(match.innings.length > 0 ? 'innings-complete' : 'innings-not-started');
  const next = change(current);
  return next.ok ? ok(updateCurrent(match, next.value)) : next;
}

export const teamsFor = ({ lineups }: MatchState, batting: Side) => ({
  batting: lineups[batting],
  bowling: lineups[opponent(batting)],
});
