import { countsAsWicket, type DepartureKind } from '../delivery/delivery';
import { err, ok, type Result } from '../result';
import { dismissBatter } from './cards';
import { addFallOfWickets, findEnd, isAlreadyOut } from './innings';
import type { Ends, InningsState } from './state';

export type CreaseError =
  | 'innings-complete'
  | 'batter-already-out'
  | 'same-player-at-both-ends'
  | 'not-at-the-crease'
  | 'no-empty-end';

export interface Openers {
  striker: string;
  nonStriker: string;
  bowler: string;
}

export function isAtCrease({ ends }: InningsState, player: string) {
  return ends.striker === player || ends.nonStriker === player;
}

const hasEmptyEnd = ({ striker, nonStriker }: Ends) => striker === null || nonStriker === null;

/** Names the players who start the innings. */
export function openInnings(
  state: InningsState,
  { striker, nonStriker, bowler }: Openers,
): Result<InningsState, CreaseError> {
  if (striker === nonStriker) return err('same-player-at-both-ends');
  const currentOver = { ...state.currentOver, bowlers: [bowler] };
  return ok({ ...state, ends: { striker, nonStriker }, currentOver });
}

/** A new batter takes the empty end. */
export function bringInBatter(
  state: InningsState,
  player: string,
): Result<InningsState, CreaseError> {
  const { end, ends } = state;
  if (end) return err('innings-complete');
  if (isAlreadyOut(state, player)) return err('batter-already-out');
  if (isAtCrease(state, player)) return err('same-player-at-both-ends');
  if (!hasEmptyEnd(ends)) return err('no-empty-end');
  const place = ends.striker === null ? 'striker' : 'nonStriker';
  return ok({ ...state, ends: { ...ends, [place]: player } });
}

function checkDeparture(state: InningsState, player: string, kind: DepartureKind) {
  if (state.end) return 'innings-complete';
  if (isAlreadyOut(state, player)) return 'batter-already-out';
  // Only a batter who has not arrived yet can be timed out.
  const isWaiting = kind === 'timed out';
  if (isWaiting && !hasEmptyEnd(state.ends)) return 'no-empty-end';
  return isAtCrease(state, player) === isWaiting ? 'not-at-the-crease' : null;
}

/** A batter leaves between two balls, or never arrived in time. */
export function removeBatter(
  state: InningsState,
  player: string,
  kind: DepartureKind,
): Result<InningsState, CreaseError> {
  const problem = checkDeparture(state, player, kind);
  if (problem) return err(problem);

  const { ends, currentOver, bowlers } = state;
  const stay = (batter: string | null) => (batter === player ? null : batter);
  const dismissal = { kind, playerOut: player, fielders: [] };
  const bowler = currentOver.bowlers.at(-1) ?? bowlers.at(-1)?.player ?? null;
  const position = { runs: state.runs, ball: currentOver.legalBalls };
  const next: InningsState = {
    ...state,
    wickets: state.wickets + (countsAsWicket(dismissal) ? 1 : 0),
    ends: { striker: stay(ends.striker), nonStriker: stay(ends.nonStriker) },
    batters: dismissBatter(state.batters, { ...dismissal, bowler }),
    fallOfWickets: addFallOfWickets(state, [dismissal], position),
  };
  return ok({ ...next, end: findEnd(next) });
}
