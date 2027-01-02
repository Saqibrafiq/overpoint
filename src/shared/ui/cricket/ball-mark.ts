import {
  countsAsWicket,
  type Delivery,
  type ExtraKind,
  extraRuns,
  isBoundary,
  totalRuns,
} from '@/domain/delivery/delivery';
import type { BallMark } from './ball-marker';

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
