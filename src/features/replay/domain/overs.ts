import {
  countsAsWicket,
  type Delivery,
  type ExtraKind,
  extraRuns,
  isBoundary,
  totalRuns,
} from '@/domain/delivery/delivery';
import type { BallMark } from '@/shared/ui/cricket/ball-marker';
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

const extraMarks: readonly (readonly [ExtraKind, string])[] = [
  ['wides', 'wd'],
  ['noBalls', 'nb'],
  ['byes', 'b'],
  ['legByes', 'lb'],
];

function extraMark(delivery: Delivery): BallMark | null {
  const extra = extraMarks.find(([kind]) => extraRuns(delivery, kind) > 0);
  if (!extra) return null;
  const runs = totalRuns(delivery);
  return { kind: 'extra', label: `${runs > 1 ? String(runs) : ''}${extra[1]}` };
}

function runsMark(delivery: Delivery): BallMark {
  const label = String(delivery.batterRuns);
  if (isBoundary(delivery, 4)) return { kind: 'four', label };
  if (isBoundary(delivery, 6)) return { kind: 'six', label };
  if (delivery.batterRuns > 0) return { kind: 'runs', label };
  const penalty = extraRuns(delivery, 'penalty');
  return penalty > 0
    ? { kind: 'extra', label: `${String(penalty)}p` }
    : { kind: 'dot', label: '•' };
}

/** The most important thing about a ball, in one to three characters. */
export function ballMark(delivery: Delivery): BallMark {
  if (delivery.dismissals.some(countsAsWicket)) return { kind: 'wicket', label: 'W' };
  return extraMark(delivery) ?? runsMark(delivery);
}
