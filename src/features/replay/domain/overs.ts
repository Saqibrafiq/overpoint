import { countsAsWicket, totalRuns } from '@/domain/delivery/delivery';
import type { ReplayBall, ReplayInnings } from './replay';

interface OverBall extends ReplayBall {
  /** The step after this ball. */
  step: number;
}

export interface OverSummary {
  index: number;
  /** Usually one. */
  bowlers: readonly string[];
  balls: readonly OverBall[];
  runs: number;
  wickets: number;
  /** Legal balls still expected in this over. */
  ballsToCome: number;
}

function summarise(index: number, balls: readonly OverBall[], ballsToCome: number): OverSummary {
  const deliveries = balls.map(({ delivery }) => delivery);
  return {
    index,
    bowlers: [...new Set(deliveries.map(({ bowler }) => bowler))],
    balls,
    runs: deliveries.reduce((sum, delivery) => sum + totalRuns(delivery), 0),
    wickets: deliveries.flatMap(({ dismissals }) => dismissals).filter(countsAsWicket).length,
    ballsToCome,
  };
}

/** Every over that has begun after the given number of balls, oldest first. */
export function oversUpTo(innings: ReplayInnings, ballsBowled: number): OverSummary[] {
  const state = innings.states[ballsBowled];
  const isOpen = state?.end === null && state.currentOver.legalBalls < state.rules.ballsPerOver;
  const played = innings.balls
    .slice(0, ballsBowled)
    .map((ball, index) => ({ ...ball, step: innings.firstStep + index + 1 }));
  const current = played.at(-1)?.over ?? 0;

  return Array.from({ length: current + 1 }, (_, index) => {
    const isInProgress = isOpen && state.completedOvers === index;
    const ballsToCome = isInProgress ? state.rules.ballsPerOver - state.currentOver.legalBalls : 0;
    return summarise(
      index,
      played.filter(({ over }) => over === index),
      ballsToCome,
    );
  });
}
