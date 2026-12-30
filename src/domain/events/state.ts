import type { Delivery } from '../delivery/delivery';
import type { InningsState } from '../innings/state';
import type { ClubRules } from '../match/club-rules';
import type { MatchResult } from '../match/match';
import type { MatchEvent, ShotDirection, Side, Toss } from './events';

interface RecordedBall {
  /** The event that recorded the ball, also after a correction. */
  eventId: string;
  delivery: Delivery;
  shot?: ShotDirection;
}

export interface MatchInnings {
  batting: Side;
  state: InningsState;
  balls: readonly RecordedBall[];
}

export type MatchOutcome =
  | Exclude<MatchResult<Side>, { type: 'undecided' }>
  | { type: 'awarded'; winner: Side }
  | { type: 'no-result' };

export interface MatchState {
  /** Every event so far, including those that were undone. */
  events: readonly MatchEvent[];
  /** The rules in force now: overs can be reduced during the match. */
  rules: ClubRules;
  /** Player ids in batting order as entered. A replacement takes the place of the player. */
  lineups: Readonly<Record<Side, readonly string[]>>;
  toss: Toss;
  innings: readonly MatchInnings[];
  /** Set between the innings when rain changes the target. */
  revisedTarget: number | null;
  /** Penalty runs awarded to a team before it batted. */
  penaltiesBefore: Readonly<Record<Side, number>>;
  /** Null until the match is decided or ended. */
  outcome: MatchOutcome | null;
}
