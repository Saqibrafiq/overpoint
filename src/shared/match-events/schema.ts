import { z } from 'zod';
import type { EventPayloads, MatchEvent, MatchEventType } from '@/domain/events/events';
import { dismissalKinds, extrasSchema } from '@/shared/match-data/schema';

/** An id from the database or the demo data. Names have spaces, so they can't slip in here. */
const playerId = z.string().regex(/^[\w-]{1,64}$/);
const eventId = z.ulid();
const count = z.int().nonnegative();
const positive = z.int().positive();
const side = z.enum(['home', 'away']);
const penaltyRuns = z.union([z.literal(1), z.literal(2)]);
const lineup = z.array(playerId).max(11);
const fraction = z.number().min(-1).max(1);

const scoredBall = z.strictObject({
  delivery: z.strictObject({
    batter: playerId,
    nonStriker: playerId.nullable(),
    bowler: playerId,
    batterRuns: count,
    extras: extrasSchema,
    dismissals: z.array(
      z.strictObject({
        kind: z.enum(dismissalKinds),
        playerOut: playerId,
        fielders: z.array(playerId),
      }),
    ),
    nonBoundary: z.boolean().exactOptional(),
  }),
  shot: z.strictObject({ x: fraction, y: fraction }).exactOptional(),
  incomingBatter: playerId.exactOptional(),
});

export const clubRulesSchema = z.strictObject({
  oversPerInnings: positive,
  playersPerSide: positive,
  maxOversPerBowler: positive.nullable(),
  wideRuns: penaltyRuns,
  noBallRuns: penaltyRuns,
  freeHit: z.boolean(),
  rebowlWides: z.boolean(),
  lastManStands: z.boolean(),
});

export const tossSchema = z.strictObject({ winner: side, decision: z.enum(['bat', 'bowl']) });

/** The compiler checks that every event has a schema, and that it fits the domain type. */
const payloads = {
  match_started: z.strictObject({
    rules: clubRulesSchema,
    lineups: z.strictObject({ home: lineup, away: lineup }),
    toss: tossSchema,
  }),
  innings_started: z.strictObject({
    batting: side,
    striker: playerId,
    nonStriker: playerId,
    bowler: playerId,
  }),
  delivery_recorded: scoredBall,
  delivery_corrected: z.strictObject({
    corrections: z.array(z.strictObject({ eventId, ball: scoredBall })).min(1),
  }),
  delivery_undone: z.strictObject({ eventId }),
  batter_retired: z.strictObject({
    batter: playerId,
    kind: z.enum(['timed out', 'retired out', 'retired hurt', 'retired not out']),
    incomingBatter: playerId.exactOptional(),
  }),
  player_replaced: z.strictObject({ team: side, player: playerId, replacement: playerId }),
  penalty_runs: z.strictObject({ team: side, runs: positive }),
  overs_reduced: z.strictObject({
    oversPerInnings: positive,
    maxOversPerBowler: positive.nullable(),
    target: positive.exactOptional(),
  }),
  innings_ended: z.strictObject({ reason: z.enum(['all-out', 'ended-early']) }),
  match_ended: z.strictObject({ winner: side.nullable() }),
  scoring_lock_transferred: z.strictObject({ deviceId: z.string().min(1).max(64) }),
} satisfies { [Type in MatchEventType]: z.ZodType<EventPayloads[Type]> };

const version1 = <Type extends MatchEventType>(type: Type) =>
  z.strictObject({
    id: eventId,
    /** The version of the payload. Stored events keep theirs forever. */
    version: z.literal(1),
    sequence: positive,
    type: z.literal(type),
    payload: payloads[type],
  });

/**
 * A stored match event, checked on the scorer's device and again on the server. Never change a
 * version once events were stored with it: add the next one, and convert the old one to it here.
 */
export const matchEventSchema = z.discriminatedUnion('type', [
  version1('match_started'),
  version1('innings_started'),
  version1('delivery_recorded'),
  version1('delivery_corrected'),
  version1('delivery_undone'),
  version1('batter_retired'),
  version1('player_replaced'),
  version1('penalty_runs'),
  version1('overs_reduced'),
  version1('innings_ended'),
  version1('match_ended'),
  version1('scoring_lock_transferred'),
]) satisfies z.ZodType<MatchEvent>;
