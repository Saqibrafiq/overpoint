import type { Delivery, DismissalKind, ExtraKind } from '@/domain/delivery/delivery';
import type { InningsState } from '@/domain/innings/state';
import type { ClubRules } from '@/domain/match/club-rules';

/** Who is involved in the next ball. */
export type Crease = Pick<Delivery, 'batter' | 'nonStriker' | 'bowler'>;

/** Stands for a fielder from outside the team. */
export const substitute = 'substitute';

export type BallKind = 'normal' | 'wide' | 'noBall' | 'bye' | 'legBye';
export type RunSource = 'bat' | 'byes' | 'legByes';
type PenaltyRules = Pick<ClubRules, 'wideRuns' | 'noBallRuns'>;

/** The batters at their ends. The last one alone always faces. */
export function creaseOf({ ends }: InningsState, bowler: string, isSwapped = false): Crease {
  const { striker, nonStriker } = ends;
  if (striker === null || nonStriker === null) {
    return { batter: striker ?? nonStriker ?? '', nonStriker: null, bowler };
  }
  return isSwapped
    ? { batter: nonStriker, nonStriker: striker, bowler }
    : { batter: striker, nonStriker, bowler };
}

interface Outcome {
  kind: BallKind;
  /** Runs the batters made, without the penalty for a wide or no-ball. */
  runs: number;
  /** How they made runs off a no-ball. */
  source?: RunSource;
}

function noBall(runs: number, source: RunSource, penalty: number) {
  const extras: Delivery['extras'] = { noBalls: penalty };
  if (source === 'bat' || runs === 0) return { batterRuns: runs, extras };
  return { batterRuns: 0, extras: { ...extras, [source]: runs } };
}

function runsOf({ kind, runs, source = 'bat' }: Outcome, rules: PenaltyRules) {
  if (kind === 'normal') return { batterRuns: runs, extras: {} };
  if (kind === 'noBall') return noBall(runs, source, rules.noBallRuns);
  if (kind === 'wide') return { batterRuns: 0, extras: { wides: rules.wideRuns + runs } };
  const extra: ExtraKind = kind === 'bye' ? 'byes' : 'legByes';
  return { batterRuns: 0, extras: runs > 0 ? { [extra]: runs } : {} };
}

/** A ball without a wicket. */
export function createBall(crease: Crease, outcome: Outcome, rules: PenaltyRules): Delivery {
  return { ...crease, ...runsOf(outcome, rules), dismissals: [] };
}

export const mainDismissals = ['bowled', 'caught', 'lbw', 'run out', 'stumped'] as const;
export const otherDismissals = [
  'hit wicket',
  'obstructing the field',
  'hit the ball twice',
] as const;

export type WicketKind = (typeof mainDismissals)[number] | (typeof otherDismissals)[number];

/** What the scorer has to answer about each kind of wicket. */
export const wicketQuestions: Record<
  WicketKind,
  { fielder: 'needed' | 'optional' | null; hasRuns: boolean; ballKinds: readonly BallKind[] }
> = {
  bowled: { fielder: null, hasRuns: false, ballKinds: ['normal'] },
  caught: { fielder: 'needed', hasRuns: false, ballKinds: ['normal'] },
  lbw: { fielder: null, hasRuns: false, ballKinds: ['normal'] },
  'run out': {
    fielder: 'optional',
    hasRuns: true,
    ballKinds: ['normal', 'wide', 'noBall', 'bye', 'legBye'],
  },
  stumped: { fielder: 'needed', hasRuns: false, ballKinds: ['normal', 'wide'] },
  'hit wicket': { fielder: null, hasRuns: false, ballKinds: ['normal', 'wide'] },
  'obstructing the field': {
    fielder: null,
    hasRuns: true,
    ballKinds: ['normal', 'wide', 'noBall', 'bye', 'legBye'],
  },
  'hit the ball twice': { fielder: null, hasRuns: false, ballKinds: ['normal', 'noBall'] },
};

export interface Wicket extends Outcome {
  how: WicketKind;
  playerOut: string;
  fielder: string | null;
}

/** A ball with a wicket. Answers to questions that this kind doesn't ask are ignored. */
export function createWicket(crease: Crease, wicket: Wicket, rules: PenaltyRules): Delivery {
  const { how, runs, playerOut } = wicket;
  const { fielder: asksFielder, hasRuns, ballKinds } = wicketQuestions[how];
  const outcome: Outcome = {
    kind: ballKinds.includes(wicket.kind) ? wicket.kind : 'normal',
    runs: hasRuns ? runs : 0,
  };
  const fielder = asksFielder ? wicket.fielder : null;
  const isOwnCatch = how === 'caught' && fielder === crease.bowler;
  const kind: DismissalKind = isOwnCatch ? 'caught and bowled' : how;
  const dismissal = {
    kind,
    playerOut: hasRuns ? playerOut : crease.batter,
    fielders: fielder ? [fielder] : [],
  };
  return { ...crease, ...runsOf(outcome, rules), dismissals: [dismissal] };
}

const extraOf: Partial<Record<ExtraKind, BallKind>> = {
  wides: 'wide',
  noBalls: 'noBall',
  byes: 'bye',
  legByes: 'legBye',
};

/** What the scorer entered for a ball, the other way round. */
export function outcomeOf({ batterRuns, extras }: Delivery, rules: PenaltyRules) {
  const found = (Object.keys(extraOf) as ExtraKind[]).find((kind) => extras[kind]);
  const kind: BallKind = (found && extraOf[found]) ?? 'normal';
  const penalty = { wide: rules.wideRuns, noBall: rules.noBallRuns }[kind as string] ?? 0;
  const ran = Object.values(extras).reduce((sum, runs) => sum + runs, 0) - penalty;
  const source: RunSource = extras.byes ? 'byes' : extras.legByes ? 'legByes' : 'bat';
  return { kind, runs: batterRuns + ran, source };
}

/** What the scorer answered about a wicket. Null if the ball had none. */
export function wicketOf(delivery: Delivery, rules: PenaltyRules): Wicket | null {
  const [dismissal] = delivery.dismissals;
  if (!dismissal) return null;
  const kind = dismissal.kind === 'caught and bowled' ? 'caught' : dismissal.kind;
  if (!(kind in wicketQuestions)) return null;
  return {
    ...outcomeOf(delivery, rules),
    how: kind as WicketKind,
    playerOut: dismissal.playerOut,
    fielder: dismissal.fielders[0] ?? null,
  };
}
