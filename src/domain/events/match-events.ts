import { relieveBowler } from '../innings/bowling';
import { bringInBatter, isAtCrease, removeBatter } from '../innings/crease';
import { addPenaltyRuns, raiseTarget, reviseInnings } from '../innings/innings';
import type { InningsState } from '../innings/state';
import { andThen, err, ok, type Result } from '../result';
import type { EventPayloads } from './events';
import type { MatchInnings, MatchState } from './state';
import {
  currentInnings,
  opponent,
  type Outcome,
  type PlayError,
  replaceInnings,
  updateCurrent,
} from './update';

/** Hands over what the player was doing at that moment. Null if they were doing nothing. */
function takeOver(
  { batting, state }: MatchInnings,
  { team, player, replacement }: EventPayloads['player_replaced'],
): Result<InningsState, PlayError> | null {
  if (batting !== team) {
    const isBowling = state.currentOver.bowlers.at(-1) === player;
    return isBowling ? ok(relieveBowler(state, replacement)) : null;
  }
  if (!isAtCrease(state, player)) return null;
  return andThen(removeBatter(state, player, 'retired hurt'), (next) =>
    bringInBatter(next, replacement),
  );
}

export function replacePlayer(
  match: MatchState,
  payload: EventPayloads['player_replaced'],
): Outcome {
  const { team, player, replacement } = payload;
  const { lineups } = match;
  const lineup = lineups[team];
  if (!lineup.includes(player)) return err('player-not-in-team');
  if (player === replacement || lineups[opponent(team)].includes(replacement)) {
    return err('player-already-playing');
  }

  const isNew = !lineup.includes(replacement);
  const next: MatchState = isNew
    ? {
        ...match,
        lineups: { ...lineups, [team]: lineup.map((id) => (id === player ? replacement : id)) },
      }
    : match;
  const current = currentInnings(match);
  const handedOver = current ? takeOver(current, payload) : null;
  if (!handedOver) return isNew ? ok(next) : err('nothing-to-replace');
  return handedOver.ok ? ok(updateCurrent(next, handedOver.value)) : handedOver;
}

/** Penalties count for the innings a team has batted, or for the one still to come. */
export function awardPenalty(
  match: MatchState,
  { team, runs }: EventPayloads['penalty_runs'],
): Outcome {
  if (!Number.isInteger(runs) || runs < 1) return err('invalid-run-count');
  const { penaltiesBefore, revisedTarget } = match;
  const index = match.innings.findIndex(({ batting }) => batting === team);
  const batted = match.innings[index];
  if (!batted) {
    return ok({
      ...match,
      penaltiesBefore: { ...penaltiesBefore, [team]: penaltiesBefore[team] + runs },
    });
  }

  const next = replaceInnings(match, index, addPenaltyRuns(batted.state, runs));
  if (index > 0) return ok(next);

  const chase = match.innings[1];
  // The other team now has to score more, whether it is already chasing or not.
  if (chase) return ok(replaceInnings(next, 1, raiseTarget(chase.state, runs)));
  return ok({ ...next, revisedTarget: revisedTarget === null ? null : revisedTarget + runs });
}

function areValidOvers(
  match: MatchState,
  { oversPerInnings, maxOversPerBowler }: EventPayloads['overs_reduced'],
) {
  const state = currentInnings(match)?.state;
  const begun = state ? state.completedOvers + (state.currentOver.legalBalls > 0 ? 1 : 0) : 0;
  return (
    Number.isInteger(oversPerInnings) &&
    oversPerInnings >= Math.max(1, begun) &&
    oversPerInnings <= match.rules.oversPerInnings &&
    (maxOversPerBowler === null || (Number.isInteger(maxOversPerBowler) && maxOversPerBowler >= 1))
  );
}

/** The target can change once the first innings is over. */
function isValidTarget({ innings: [first] }: MatchState, target: number) {
  const isFirstOver = first !== undefined && first.state.end !== null;
  return isFirstOver && Number.isInteger(target) && target >= 1;
}

export function reduceOvers(match: MatchState, payload: EventPayloads['overs_reduced']): Outcome {
  const { oversPerInnings: maxOvers, maxOversPerBowler, target } = payload;
  if (!areValidOvers(match, payload)) return err('invalid-overs');
  if (target !== undefined && !isValidTarget(match, target)) return err('invalid-target');

  const rules = { ...match.rules, oversPerInnings: maxOvers, maxOversPerBowler };
  const next = { ...match, rules, revisedTarget: target ?? match.revisedTarget };
  const state = currentInnings(match)?.state;
  if (!state) return ok(next);
  const limits = { maxOvers, maxOversPerBowler, target: target ?? state.target };
  return ok(updateCurrent(next, reviseInnings(state, limits)));
}
