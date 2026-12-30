import type { Delivery } from '@/domain/delivery/delivery';
import {
  addPenaltyRuns,
  applyDelivery,
  closeInnings,
  startInnings,
} from '@/domain/innings/innings';
import type { InningsError } from '@/domain/innings/innings';
import type { InningsRules, InningsState } from '@/domain/innings/state';
import { superOverRules } from '@/domain/match/match';
import { err, ok, type Result } from '@/domain/result';
import type { BallData, InningsData, MatchFile } from './schema';

const wicketsPerInnings = 10;

/** One recorded ball with names instead of positions. */
export function toDelivery(ball: BallData, players: readonly string[]): Delivery {
  const [batter, nonStriker, bowler, batterRuns, details = {}] = ball;
  // The pipeline guarantees valid positions; an empty name would fail its reconciliation.
  const name = (position: number) => players[position] ?? '';
  return {
    batter: name(batter),
    nonStriker: name(nonStriker),
    bowler: name(bowler),
    batterRuns,
    extras: details.extras ?? {},
    dismissals: (details.dismissals ?? []).map(({ kind, out, fielders = [] }) => ({
      kind,
      playerOut: name(out),
      fielders: fielders.map(name),
    })),
    ...(details.nonBoundary && { nonBoundary: true }),
  };
}

function rulesFor(innings: InningsData, ballsPerOver: number): InningsRules {
  return {
    ballsPerOver,
    maxOvers: innings.maxOvers,
    maxWickets: innings.superOver ? superOverRules.maxWickets : wicketsPerInnings,
    ...(innings.miscountedOvers && { miscountedOvers: innings.miscountedOvers }),
  };
}

function finish(state: InningsState, { penaltyAfter, closed }: InningsData) {
  const total = penaltyAfter ? addPenaltyRuns(state, penaltyAfter) : state;
  return closed ? closeInnings(total, closed) : total;
}

export interface ReplayError {
  ball: number;
  error: InningsError;
}

/**
 * Replays a recorded innings. Returns the state before the first ball and after every ball, so
 * `states[n]` is the innings after `n` balls. The last one includes how the innings was closed.
 */
export function replayInnings(
  match: Pick<MatchFile, 'players' | 'ballsPerOver'>,
  innings: InningsData,
): Result<InningsState[], ReplayError> {
  const start = startInnings(rulesFor(innings, match.ballsPerOver), innings.target ?? null);
  let state = innings.penaltyBefore ? addPenaltyRuns(start, innings.penaltyBefore) : start;
  const states = [state];

  for (const [index, ball] of innings.balls.entries()) {
    const result = applyDelivery(state, toDelivery(ball, match.players));
    if (!result.ok) return err({ ball: index, error: result.error });
    state = result.value;
    states.push(state);
  }

  states[states.length - 1] = finish(state, innings);
  return ok(states);
}
