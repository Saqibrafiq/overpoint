import { err, ok, type Result } from '../result';

export type ExtraKind = 'wides' | 'noBalls' | 'byes' | 'legByes' | 'penalty';

export type DismissalKind =
  | 'bowled'
  | 'caught'
  | 'caught and bowled'
  | 'lbw'
  | 'stumped'
  | 'hit wicket'
  | 'run out'
  | 'obstructing the field'
  | 'handled the ball'
  | 'hit the ball twice'
  | 'timed out'
  | 'retired out'
  | 'retired hurt'
  | 'retired not out';

/** A batter who leaves, or never arrives, between two balls. */
export type DepartureKind = Extract<
  DismissalKind,
  'timed out' | 'retired out' | 'retired hurt' | 'retired not out'
>;

export interface Dismissal {
  kind: DismissalKind;
  playerOut: string;
  fielders: readonly string[];
}

/** One ball as it was bowled. Players are identified by id. */
export interface Delivery {
  batter: string;
  /** Null for the last batter batting alone, where club rules allow it. */
  nonStriker: string | null;
  bowler: string;
  batterRuns: number;
  extras: Readonly<Partial<Record<ExtraKind, number>>>;
  /** Usually empty or one entry. A retirement can share a ball with a wicket. */
  dismissals: readonly Dismissal[];
  /** Set when four or six were run, or came from overthrows, instead of a boundary. */
  nonBoundary?: boolean;
}

/** What club rules can change about a single ball. Without them the Laws apply. */
export interface DeliveryRules {
  /** Runs a wide or no-ball is worth before the batters run. */
  wideRuns?: number;
  noBallRuns?: number;
  /** False when a wide counts as one of the balls of the over. */
  rebowlWides?: boolean;
}

export type DeliveryError =
  | 'invalid-run-count'
  | 'impossible-extras'
  | 'same-player-at-both-ends'
  | 'impossible-dismissal'
  | 'dismissed-player-not-batting';

const bowlerWickets: ReadonlySet<DismissalKind> = new Set([
  'bowled',
  'caught',
  'caught and bowled',
  'lbw',
  'stumped',
  'hit wicket',
]);

/** The batter leaves, but the team does not lose a wicket and the batter may return. */
const temporaryRetirements: ReadonlySet<DismissalKind> = new Set([
  'retired hurt',
  'retired not out',
]);

/** Not caused by the ball, so possible whatever was bowled. */
const unrelatedToBall: readonly DepartureKind[] = [
  'timed out',
  'retired out',
  'retired hurt',
  'retired not out',
];
const possibleOnWide: ReadonlySet<DismissalKind> = new Set([
  ...unrelatedToBall,
  'stumped',
  'hit wicket',
  'run out',
  'obstructing the field',
]);
const possibleOnNoBall: ReadonlySet<DismissalKind> = new Set([
  ...unrelatedToBall,
  'run out',
  'obstructing the field',
  'handled the ball',
  'hit the ball twice',
]);

export function extraRuns(delivery: Delivery, ...kinds: ExtraKind[]) {
  return kinds.reduce((sum, kind) => sum + (delivery.extras[kind] ?? 0), 0);
}

export function isWide(delivery: Delivery) {
  return extraRuns(delivery, 'wides') > 0;
}

export function isNoBall(delivery: Delivery) {
  return extraRuns(delivery, 'noBalls') > 0;
}

/** Wides and no-balls are bowled again, unless club rules count wides towards the over. */
export function countsInOver(delivery: Delivery, { rebowlWides = true }: DeliveryRules = {}) {
  return !isNoBall(delivery) && (!isWide(delivery) || !rebowlWides);
}

export function totalRuns(delivery: Delivery) {
  return (
    delivery.batterRuns + extraRuns(delivery, 'wides', 'noBalls', 'byes', 'legByes', 'penalty')
  );
}

/** Byes, leg byes and penalties are not charged to the bowler. */
export function runsConceded(delivery: Delivery) {
  return delivery.batterRuns + extraRuns(delivery, 'wides', 'noBalls');
}

export function isBoundary(delivery: Delivery, runs: 4 | 6) {
  return delivery.batterRuns === runs && !delivery.nonBoundary;
}

export function countsAsWicket({ kind }: Dismissal) {
  return !temporaryRetirements.has(kind);
}

export function isDeparture(kind: DismissalKind): kind is DepartureKind {
  return unrelatedToBall.some((departure) => departure === kind);
}

/** Only these count off a no-ball, and off a free hit. */
export function isPossibleOnNoBall({ kind }: Dismissal) {
  return possibleOnNoBall.has(kind);
}

export function isBowlerWicket({ kind }: Dismissal) {
  return bowlerWickets.has(kind);
}

/** Whether the batters end up at swapped ends. Boundaries are even, so they never change this. */
export function battersCrossed(
  delivery: Delivery,
  { wideRuns = 1, noBallRuns = 1 }: DeliveryRules = {},
) {
  // The penalty for a wide or no-ball is not run; only the rest is.
  const automatic = (isWide(delivery) ? wideRuns : 0) + (isNoBall(delivery) ? noBallRuns : 0);
  const ran =
    delivery.batterRuns + extraRuns(delivery, 'wides', 'noBalls', 'byes', 'legByes') - automatic;
  return ran % 2 === 1;
}

function hasValidRunCounts({ batterRuns, extras }: Delivery) {
  return [batterRuns, ...Object.values(extras)].every(
    (runs) => Number.isInteger(runs) && runs >= 0,
  );
}

/** At most one of these describes how the runs came about; a no-ball can add to any but a wide. */
function hasPossibleExtras(delivery: Delivery) {
  const sources = [
    delivery.batterRuns,
    extraRuns(delivery, 'byes'),
    extraRuns(delivery, 'legByes'),
    extraRuns(delivery, 'wides'),
  ].filter((runs) => runs > 0);
  return sources.length <= 1 && !(isWide(delivery) && isNoBall(delivery));
}

function hasPossibleDismissals(delivery: Delivery) {
  return delivery.dismissals.every((dismissal) => {
    if (isWide(delivery)) return possibleOnWide.has(dismissal.kind);
    return !isNoBall(delivery) || isPossibleOnNoBall(dismissal);
  });
}

/** Teams can time out or retire players who never reached the crease; others must be batting. */
function dismissesBattersOnly({ batter, nonStriker, dismissals }: Delivery) {
  return dismissals.every(
    ({ kind, playerOut }) =>
      kind === 'timed out' ||
      kind === 'retired out' ||
      playerOut === batter ||
      playerOut === nonStriker,
  );
}

const rules: readonly [DeliveryError, (delivery: Delivery) => boolean][] = [
  ['invalid-run-count', hasValidRunCounts],
  ['impossible-extras', hasPossibleExtras],
  ['same-player-at-both-ends', ({ batter, nonStriker }) => batter !== nonStriker],
  ['impossible-dismissal', hasPossibleDismissals],
  ['dismissed-player-not-batting', dismissesBattersOnly],
];

/** Checks a delivery on its own, without the state of the innings. */
export function validateDelivery(delivery: Delivery): Result<Delivery, DeliveryError> {
  const broken = rules.find(([, isValid]) => !isValid(delivery));
  return broken ? err(broken[0]) : ok(delivery);
}
