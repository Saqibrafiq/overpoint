import {
  battersCrossed,
  countsAsWicket,
  type Delivery,
  type DeliveryError,
  totalRuns,
  validateDelivery,
} from '../delivery/delivery';
import { err, ok, type Result } from '../result';
import { updateBatters, updateBowlers, updateOver, updatePartnerships } from './cards';
import type { CurrentOver, Ends, InningsEnd, InningsRules, InningsState } from './state';

export type InningsError =
  DeliveryError | 'innings-complete' | 'batter-already-out' | 'too-many-wickets';

const emptyOver: CurrentOver = { legalBalls: 0, conceded: 0, bowlers: [] };

export function startInnings(rules: InningsRules, target: number | null = null): InningsState {
  return {
    rules,
    target,
    runs: 0,
    wickets: 0,
    completedOvers: 0,
    currentOver: emptyOver,
    ends: { striker: null, nonStriker: null },
    batters: [],
    bowlers: [],
    partnerships: [],
    fallOfWickets: [],
    end: null,
  };
}

function findEnd(state: InningsState): InningsEnd | null {
  if (state.target !== null && state.runs >= state.target) return 'target';
  if (state.wickets >= state.rules.maxWickets) return 'all-out';
  if (state.completedOvers >= state.rules.maxOvers) return 'overs';
  return null;
}

const swap = ({ striker, nonStriker }: Ends): Ends => ({
  striker: nonStriker,
  nonStriker: striker,
});

/**
 * Who should face next under the current Laws, where a new batter takes the place of the one who
 * is out. Recorded matches name the batters for every ball, and those names always win.
 */
function nextEnds(delivery: Delivery, isOverComplete: boolean): Ends {
  const { batter, nonStriker, dismissals } = delivery;
  const isOut = (player: string) => dismissals.some(({ playerOut }) => playerOut === player);
  const ends: Ends = {
    striker: isOut(batter) ? null : batter,
    nonStriker: isOut(nonStriker) ? null : nonStriker,
  };
  // Crossing and the end of the over cancel each other out.
  return battersCrossed(delivery) === isOverComplete ? ends : swap(ends);
}

function isAlreadyOut(state: InningsState, player: string) {
  const dismissal = state.batters.find((card) => card.player === player)?.dismissal;
  return dismissal !== undefined && countsAsWicket(dismissal);
}

function checkState(state: InningsState, delivery: Delivery): InningsError | null {
  const wickets = delivery.dismissals.filter(countsAsWicket).length;
  const players = [
    delivery.batter,
    delivery.nonStriker,
    ...delivery.dismissals.map(({ playerOut }) => playerOut),
  ];
  if (state.end) return 'innings-complete';
  if (players.some((player) => isAlreadyOut(state, player))) return 'batter-already-out';
  if (state.wickets + wickets > state.rules.maxWickets) return 'too-many-wickets';
  return null;
}

function addFallOfWickets(state: InningsState, delivery: Delivery, legalBalls: number) {
  const fallen = delivery.dismissals.filter(countsAsWicket).map(({ playerOut }) => ({
    player: playerOut,
    runs: state.runs + totalRuns(delivery),
    over: state.completedOvers,
    ball: legalBalls,
  }));
  return [...state.fallOfWickets, ...fallen];
}

/** Plays one ball. Returns a new state; the given one never changes. */
export function applyDelivery(
  state: InningsState,
  delivery: Delivery,
): Result<InningsState, InningsError> {
  const validated = validateDelivery(delivery);
  if (!validated.ok) return validated;
  const problem = checkState(state, delivery);
  if (problem) return err(problem);

  const over = updateOver(state.currentOver, delivery);
  const overLength =
    state.rules.miscountedOvers?.[state.completedOvers] ?? state.rules.ballsPerOver;
  const isOverComplete = over.legalBalls >= overLength;
  const fallOfWickets = addFallOfWickets(state, delivery, over.legalBalls);

  const next: InningsState = {
    ...state,
    runs: state.runs + totalRuns(delivery),
    wickets: fallOfWickets.length,
    completedOvers: state.completedOvers + (isOverComplete ? 1 : 0),
    currentOver: isOverComplete ? emptyOver : over,
    ends: nextEnds(delivery, isOverComplete),
    batters: updateBatters(state.batters, delivery),
    bowlers: updateBowlers(state.bowlers, delivery, isOverComplete ? over : null),
    partnerships: updatePartnerships(state.partnerships, delivery),
    fallOfWickets,
  };
  return ok({ ...next, end: findEnd(next) });
}

/** Penalty runs awarded between balls, before the innings or after it. */
export function addPenaltyRuns(state: InningsState, runs: number): InningsState {
  const next = { ...state, runs: state.runs + runs };
  return { ...next, end: state.end ?? findEnd(next) };
}

/**
 * Closes an innings that stopped before its natural end. It is `all-out` if injuries left no
 * batter to come in, and `ended-early` if play stopped, usually because of rain.
 */
export function closeInnings(
  state: InningsState,
  reason: Extract<InningsEnd, 'all-out' | 'ended-early'>,
): InningsState {
  return { ...state, end: state.end ?? reason };
}
