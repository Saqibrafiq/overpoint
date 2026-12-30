import type { Delivery } from '@/domain/delivery/delivery';
import type { InningsState } from '@/domain/innings/state';
import { AppError } from '@/shared/lib/errors';
import { replayInnings, toDelivery } from '@/shared/match-data/replay-innings';
import type { InningsData, MatchFile } from '@/shared/match-data/schema';

/** Team A bats first in the match. */
export type Side = 'a' | 'b';

export interface ReplayBall {
  delivery: Delivery;
  /** The first over is 0. */
  over: number;
  /** Counts every ball of the over, wides and no-balls included, from 1. */
  numberInOver: number;
  /** As scorers write it: 17.3 is the third legal ball of the 18th over. */
  label: string;
}

export interface ReplayInnings {
  index: number;
  side: Side;
  team: string;
  opponent: string;
  /** 1 for the first super over and 0 for a normal innings. */
  superOver: number;
  balls: readonly ReplayBall[];
  /** `states[n]` is the innings after `n` balls. */
  states: readonly InningsState[];
  /** The step before the first ball of this innings. */
  firstStep: number;
}

/**
 * A match as a line of steps. Every innings has one step before its first ball and one after each
 * ball, so the last step is the end of the match.
 */
export interface Replay {
  teams: Record<Side, string>;
  innings: readonly ReplayInnings[];
  lastStep: number;
}

export interface Position {
  step: number;
  innings: ReplayInnings;
  /** Balls bowled in this innings so far. */
  balls: number;
  state: InningsState;
  /** The ball that led here. Missing before the first ball of an innings. */
  ball: ReplayBall | undefined;
}

function toBalls(match: MatchFile, { balls }: InningsData, states: readonly InningsState[]) {
  let numberInOver = 0;
  let previousOver = -1;
  return balls.map((data, index): ReplayBall => {
    const { completedOvers: over = 0, currentOver } = states[index] ?? {};
    numberInOver = over === previousOver ? numberInOver + 1 : 1;
    previousOver = over;
    const legalBall = (currentOver?.legalBalls ?? 0) + 1;
    return {
      delivery: toDelivery(data, match.players),
      over,
      numberInOver,
      label: `${String(over)}.${String(legalBall)}`,
    };
  });
}

export function createReplay(match: MatchFile): Replay {
  const firstTeam = match.innings[0]?.team ?? 0;
  const secondTeam = firstTeam === 0 ? 1 : 0;
  let nextStep = 0;

  const innings = match.innings.map((data, index): ReplayInnings => {
    const states = replayInnings(match, data);
    if (!states.ok) {
      const context = { matchId: match.id };
      throw new AppError('unexpected', 'unexpected', { cause: states.error, context });
    }
    const firstStep = nextStep;
    nextStep += states.value.length;
    return {
      index,
      side: data.team === firstTeam ? 'a' : 'b',
      team: match.teams[data.team],
      opponent: match.teams[data.team === 0 ? 1 : 0],
      superOver: Math.floor(index / 2),
      balls: toBalls(match, data, states.value),
      states: states.value,
      firstStep,
    };
  });

  return {
    teams: { a: match.teams[firstTeam], b: match.teams[secondTeam] },
    innings,
    lastStep: nextStep - 1,
  };
}

/** Where a step is in the match. Steps outside the match give its start or end. */
export function locate({ innings, lastStep }: Replay, step: number): Position {
  const inside = Math.min(Math.max(step, 0), lastStep);
  const current = innings.findLast(({ firstStep }) => firstStep <= inside);
  const balls = inside - (current?.firstStep ?? 0);
  const state = current?.states[balls];
  if (!current || !state) throw new AppError('unexpected', 'unexpected');
  return { step: inside, innings: current, balls, state, ball: current.balls[balls - 1] };
}

/** A short name for a step that stays the same in links: innings, over and ball of the over. */
export function refAt(replay: Replay, step: number) {
  const { innings, ball } = locate(replay, step);
  if (step <= 0) return null;
  const inOver = ball ? `${String(ball.over)}.${String(ball.numberInOver)}` : '0.0';
  return `${String(innings.index + 1)}-${inOver}`;
}

/** The step a link points to, or the start if the match has no such ball. */
export function stepFromRef(replay: Replay, ref: string | null) {
  const [inningsNumber, over, numberInOver] = (ref ?? '').split(/[-.]/).map(Number);
  const innings = replay.innings[(inningsNumber ?? 0) - 1];
  if (!innings) return 0;
  if (over === 0 && numberInOver === 0) return innings.firstStep;
  const index = innings.balls.findIndex(
    (ball) => ball.over === over && ball.numberInOver === numberInOver,
  );
  return index < 0 ? 0 : innings.firstStep + index + 1;
}

function endsOver({ states, balls }: ReplayInnings, ballsBowled: number) {
  if (ballsBowled === 0) return false;
  if (ballsBowled === balls.length) return true;
  return states[ballsBowled]?.completedOvers !== states[ballsBowled - 1]?.completedOvers;
}

function startsOver({ balls }: ReplayInnings, ballsBowled: number) {
  return ballsBowled === 0 || balls[ballsBowled]?.numberInOver === 1;
}

/** The last step at which an over or innings had just ended, or null before the first one. */
export function latestOverEnd(replay: Replay, step: number) {
  for (let candidate = step; candidate > 0; candidate -= 1) {
    const { innings, balls } = locate(replay, candidate);
    if (endsOver(innings, balls)) return candidate;
  }
  return null;
}

/** Moves to the next end of an over, or back to the start of the current or previous one. */
export function overStep(replay: Replay, step: number, direction: 1 | -1) {
  const isStop = direction === 1 ? endsOver : startsOver;
  for (let next = step + direction; next > 0 && next < replay.lastStep; next += direction) {
    const { innings, balls } = locate(replay, next);
    if (isStop(innings, balls)) return next;
  }
  return direction === 1 ? replay.lastStep : 0;
}
