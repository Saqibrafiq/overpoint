import {
  battersCrossed,
  countsAsWicket,
  countsInOver,
  type Delivery,
  type DeliveryError,
  type Dismissal,
  isNoBall,
  isPossibleOnNoBall,
  isWide,
  totalRuns,
  validateDelivery,
} from '../delivery/delivery';
import { err, ok, type Result } from '../result';
import { updateBatters, updateBowlers, updateOver, updatePartnerships } from './cards';
import type { CurrentOver, Ends, InningsEnd, InningsRules, InningsState } from './state';

export type InningsError =
  | DeliveryError
  | 'innings-complete'
  | 'batter-already-out'
  | 'too-many-wickets'
  | 'non-striker-missing'
  | 'not-out-on-free-hit';

const emptyOver: CurrentOver = { legalBalls: 0, conceded: 0, bowlers: [] };

export function startInnings(rules: InningsRules, target: number | null = null): InningsState {
  return {
    rules,
    target,
    runs: 0,
    wickets: 0,
    completedOvers: 0,
    currentOver: emptyOver,
    previousBowlers: [],
    isFreeHit: false,
    ends: { striker: null, nonStriker: null },
    batters: [],
    bowlers: [],
    partnerships: [],
    fallOfWickets: [],
    end: null,
  };
}

export function findEnd(state: InningsState): InningsEnd | null {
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
function nextEnds(delivery: Delivery, { rules }: InningsState, isOverComplete: boolean): Ends {
  const { batter, nonStriker, dismissals } = delivery;
  const isOut = (player: string) => dismissals.some(({ playerOut }) => playerOut === player);
  const ends: Ends = {
    striker: isOut(batter) ? null : batter,
    nonStriker: nonStriker === null || isOut(nonStriker) ? null : nonStriker,
  };
  // Someone batting alone faces every ball.
  if (nonStriker === null) return ends;
  // Crossing and the end of the over cancel each other out.
  return battersCrossed(delivery, rules) === isOverComplete ? ends : swap(ends);
}

export function isAlreadyOut(state: InningsState, player: string | null) {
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
  const { rules, isFreeHit } = state;
  if (state.end) return 'innings-complete';
  if (delivery.nonStriker === null && !rules.lastManStands) return 'non-striker-missing';
  if (players.some((player) => isAlreadyOut(state, player))) return 'batter-already-out';
  if (isFreeHit && !delivery.dismissals.every(isPossibleOnNoBall)) return 'not-out-on-free-hit';
  if (state.wickets + wickets > rules.maxWickets) return 'too-many-wickets';
  return null;
}

/** Adds the wickets that fell at this score. Temporary retirements are not among them. */
export function addFallOfWickets(
  state: InningsState,
  dismissals: readonly Dismissal[],
  { runs, ball }: { runs: number; ball: number },
) {
  const fallen = dismissals
    .filter(countsAsWicket)
    .map(({ playerOut }) => ({ player: playerOut, runs, over: state.completedOvers, ball }));
  return [...state.fallOfWickets, ...fallen];
}

/** A free hit stays until a ball that is neither a wide nor a no-ball. */
function isNextFreeHit({ rules, isFreeHit }: InningsState, delivery: Delivery) {
  return Boolean(rules.freeHit) && (isNoBall(delivery) || (isFreeHit && isWide(delivery)));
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

  const over = updateOver(state.currentOver, delivery, state.rules);
  const overLength =
    state.rules.miscountedOvers?.[state.completedOvers] ?? state.rules.ballsPerOver;
  const isOverComplete = over.legalBalls >= overLength;
  const runs = state.runs + totalRuns(delivery);
  const fallOfWickets = addFallOfWickets(state, delivery.dismissals, {
    runs,
    ball: over.legalBalls,
  });

  const next: InningsState = {
    ...state,
    runs,
    wickets: fallOfWickets.length,
    completedOvers: state.completedOvers + (isOverComplete ? 1 : 0),
    currentOver: isOverComplete ? emptyOver : over,
    previousBowlers: isOverComplete ? over.bowlers : state.previousBowlers,
    isFreeHit: isNextFreeHit(state, delivery),
    ends: nextEnds(delivery, state, isOverComplete),
    batters: updateBatters(state.batters, delivery),
    bowlers: updateBowlers(state.bowlers, delivery, {
      countsInOver: countsInOver(delivery, state.rules),
      completedOver: isOverComplete ? over : null,
    }),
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

/** The other team was awarded runs, so a chase needs more. */
export function raiseTarget(state: InningsState, runs: number): InningsState {
  return { ...state, target: state.target === null ? null : state.target + runs };
}

/** Rain can shorten an innings, change its target, or both. */
export function reviseInnings(
  state: InningsState,
  {
    target,
    ...limits
  }: Pick<InningsRules, 'maxOvers' | 'maxOversPerBowler'> & Pick<InningsState, 'target'>,
): InningsState {
  const next = { ...state, target, rules: { ...state.rules, ...limits } };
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
