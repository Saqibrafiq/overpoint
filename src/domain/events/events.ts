import type { Delivery, DepartureKind } from '../delivery/delivery';
import type { InningsEnd } from '../innings/state';
import type { ClubRules } from '../match/club-rules';

export type Side = 'home' | 'away';

/** Where a shot went, seen from the striker: the boundary is at a distance of one. */
export interface ShotDirection {
  x: number;
  y: number;
}

/** A ball as the scorer entered it. */
export interface ScoredBall {
  delivery: Delivery;
  shot?: ShotDirection;
  /** Who comes in after a wicket, if the innings goes on. */
  incomingBatter?: string;
}

export interface Toss {
  winner: Side;
  decision: 'bat' | 'bowl';
}

/**
 * What each event records. Players are always ids, never names, so an event can be shown to
 * anyone and consent decides which name goes with it.
 */
export interface EventPayloads {
  match_started: {
    rules: ClubRules;
    lineups: Readonly<Record<Side, readonly string[]>>;
    toss: Toss;
  };
  innings_started: { batting: Side; striker: string; nonStriker: string; bowler: string };
  delivery_recorded: ScoredBall;
  /** Replaces one or more balls at once, for mistakes that affect several of them. */
  delivery_corrected: { corrections: readonly { eventId: string; ball: ScoredBall }[] };
  /** Takes back a ball or any other scoring event. */
  delivery_undone: { eventId: string };
  batter_retired: { batter: string; kind: DepartureKind; incomingBatter?: string };
  /** Someone takes over from an injured player: to finish an over, or for the rest of the match. */
  player_replaced: { team: Side; player: string; replacement: string };
  penalty_runs: { team: Side; runs: number };
  overs_reduced: { oversPerInnings: number; maxOversPerBowler: number | null; target?: number };
  /** Only for innings that stop before their natural end. */
  innings_ended: { reason: Extract<InningsEnd, 'all-out' | 'ended-early'> };
  /** Only for matches that stop before their natural end. Without a winner there is no result. */
  match_ended: { winner: Side | null };
  scoring_lock_transferred: { deviceId: string };
}

export type MatchEventType = keyof EventPayloads;

/** One recorded fact about a match. Events are never changed; the sequence starts at one. */
export type MatchEvent<Type extends MatchEventType = MatchEventType> = {
  [T in Type]: { id: string; sequence: number; type: T; payload: EventPayloads[T] };
}[Type];
