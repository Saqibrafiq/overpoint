import { z } from 'zod';

const count = z.int().nonnegative();
const teamIndex = z.union([z.literal(0), z.literal(1)]);

export const extrasSchema = z.object({
  wides: count.exactOptional(),
  noBalls: count.exactOptional(),
  byes: count.exactOptional(),
  legByes: count.exactOptional(),
  penalty: count.exactOptional(),
});

export const dismissalKinds = [
  'bowled',
  'caught',
  'caught and bowled',
  'lbw',
  'stumped',
  'hit wicket',
  'run out',
  'obstructing the field',
  'handled the ball',
  'hit the ball twice',
  'timed out',
  'retired out',
  'retired hurt',
  'retired not out',
] as const;

/** Players are positions in the match's `players` list, to keep files small. */
const dismissalSchema = z.object({
  kind: z.enum(dismissalKinds),
  out: count,
  fielders: z.array(count).optional(),
});

/** Batter, non-striker, bowler, runs off the bat, and the details that most balls don't have. */
const ballSchema = z.tuple([
  count,
  count,
  count,
  count,
  z
    .object({
      extras: extrasSchema.optional(),
      dismissals: z.array(dismissalSchema).optional(),
      nonBoundary: z.literal(true).optional(),
    })
    .optional(),
]);

const inningsSchema = z.object({
  team: teamIndex,
  superOver: z.literal(true).optional(),
  maxOvers: count,
  /** Runs to win, for the team batting second. Missing if rain changed it without a record. */
  target: count.optional(),
  /** Set when rain ended the chase: the score that would have tied, by the rain rule. */
  par: count.optional(),
  penaltyBefore: count.optional(),
  penaltyAfter: count.optional(),
  miscountedOvers: z.record(z.string().regex(/^\d+$/), count).optional(),
  /** Set when the innings stopped before its overs, wickets or target were reached. */
  closed: z.enum(['all-out', 'ended-early']).optional(),
  balls: z.array(ballSchema),
});

export const outcomeSchema = z.object({
  type: z.enum(['win', 'tie', 'no-result']),
  /** Also set for a tie that was broken. */
  winner: teamIndex.optional(),
  by: z.enum(['runs', 'wickets']).optional(),
  margin: count.optional(),
  tiebreak: z.enum(['super-over', 'bowl-out']).optional(),
  /** Such as D/L when rain changed the match, or Awarded. */
  method: z.string().optional(),
});

/** One generated match file. Change `version` with every incompatible change. */
export const matchFileSchema = z.object({
  version: z.literal(1),
  id: z.string(),
  date: z.iso.date(),
  season: z.string(),
  format: z.enum(['T20', 'ODI']),
  gender: z.enum(['male', 'female']),
  competition: z.string().optional(),
  stage: z.string().optional(),
  venue: z.string(),
  city: z.string().optional(),
  teams: z.tuple([z.string(), z.string()]),
  toss: z.object({ winner: teamIndex, decision: z.enum(['bat', 'field']) }),
  playerOfMatch: z.array(z.string()).optional(),
  players: z.array(z.string()),
  ballsPerOver: count,
  outcome: outcomeSchema,
  innings: z.array(inningsSchema),
});

export type MatchFile = z.infer<typeof matchFileSchema>;
export type InningsData = MatchFile['innings'][number];
export type BallData = InningsData['balls'][number];
