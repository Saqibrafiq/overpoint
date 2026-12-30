import { z } from 'zod';
import { matchFileSchema, outcomeSchema } from './schema';

const scoreSchema = z.object({
  team: z.union([z.literal(0), z.literal(1)]),
  runs: z.int().nonnegative(),
  wickets: z.int().nonnegative(),
  /** In cricket notation: 19.2 is 19 overs and 2 balls. */
  overs: z.string(),
});

export const matchSummarySchema = matchFileSchema
  .pick({
    id: true,
    date: true,
    season: true,
    format: true,
    gender: true,
    competition: true,
    stage: true,
    venue: true,
    city: true,
    teams: true,
  })
  .extend({ outcome: outcomeSchema, scores: z.array(scoreSchema) });

/** The generated list of all matches, newest first. */
export const matchIndexSchema = z.object({
  version: z.literal(1),
  /** The newest date that the data can contain. */
  snapshot: z.iso.date(),
  matches: z.array(matchSummarySchema),
});

export type MatchIndex = z.infer<typeof matchIndexSchema>;
export type MatchSummary = z.infer<typeof matchSummarySchema>;
