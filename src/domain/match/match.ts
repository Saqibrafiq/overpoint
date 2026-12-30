import type { InningsRules, InningsState } from '../innings/state';
import { wicketsInHand } from '../innings/rates';

export const superOverRules: InningsRules = { ballsPerOver: 6, maxOvers: 1, maxWickets: 2 };

interface TeamInnings<Team> {
  team: Team;
  innings: InningsState;
}

/** Two innings in the order they were batted. The second one carries the target. */
export interface Contest<Team extends string = string> {
  first: TeamInnings<Team>;
  second: TeamInnings<Team>;
}

export type MatchResult<Team extends string = string> =
  | { type: 'win'; winner: Team; by: 'runs' | 'wickets'; margin: number }
  /** The winner is null if the tie was never broken. */
  | { type: 'tie'; superOverWinner: Team | null }
  /** Play stopped before the innings could decide it. A result then needs the official record. */
  | { type: 'undecided' };

/** Runs needed to win: one more than the first innings, unless rain changed the target. */
export function targetFor(firstInnings: InningsState, adjustedTarget?: number) {
  return adjustedTarget ?? firstInnings.runs + 1;
}

function decideContest<Team extends string>({ first, second }: Contest<Team>): MatchResult<Team> {
  const { target, runs, end } = second.innings;
  if (target === null || end === null || end === 'ended-early') return { type: 'undecided' };
  if (end === 'target') {
    const margin = wicketsInHand(second.innings);
    return { type: 'win', winner: second.team, by: 'wickets', margin };
  }

  // Measured from the target, so margins are right for adjusted targets as well.
  const margin = target - 1 - runs;
  if (margin === 0) return { type: 'tie', superOverWinner: null };
  return { type: 'win', winner: first.team, by: 'runs', margin };
}

/** The result of a match. Tied super overs are followed by another until one is won. */
export function decideMatch<Team extends string>(
  match: Contest<Team>,
  superOvers: readonly Contest<Team>[] = [],
): MatchResult<Team> {
  const result = decideContest(match);
  if (result.type !== 'tie') return result;

  const decider = superOvers.map(decideContest).find(({ type }) => type === 'win');
  return { type: 'tie', superOverWinner: decider?.type === 'win' ? decider.winner : null };
}
