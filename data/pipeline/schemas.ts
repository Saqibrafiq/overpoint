import { z } from 'zod';
import { dismissalKinds } from '@/shared/match-data/schema';

const count = z.int().nonnegative();
/** Some counts are written as text, such as `"balls": "5"`. */
const looseCount = z.coerce.number().pipe(count);

const deliverySchema = z.object({
  batter: z.string(),
  non_striker: z.string(),
  bowler: z.string(),
  runs: z.object({
    batter: count,
    extras: count,
    total: count,
    non_boundary: z.boolean().optional(),
  }),
  extras: z
    .object({
      wides: count.optional(),
      noballs: count.optional(),
      byes: count.optional(),
      legbyes: count.optional(),
      penalty: count.optional(),
    })
    .optional(),
  wickets: z
    .array(
      z.object({
        kind: z.enum(dismissalKinds),
        player_out: z.string(),
        fielders: z.array(z.object({ name: z.string().optional() })).optional(),
      }),
    )
    .optional(),
});

const inningsSchema = z.object({
  team: z.string(),
  overs: z.array(z.object({ over: count, deliveries: z.array(deliverySchema) })).default([]),
  absent_hurt: z.array(z.string()).default([]),
  penalty_runs: z.object({ pre: count.optional(), post: count.optional() }).optional(),
  miscounted_overs: z
    // Overs count from 0 here, as in the domain layer.
    .record(
      z.string(),
      z.object({ balls: looseCount }).transform(({ balls }) => balls),
    )
    .optional(),
  target: z.object({ runs: count.optional(), overs: z.number().optional() }).optional(),
  super_over: z.boolean().optional(),
});

/** The parts of a Cricsheet file (format 1.x) that Overpoint uses. Unknown fields are ignored. */
export const sourceMatchSchema = z.object({
  meta: z.object({ data_version: z.string().startsWith('1.') }),
  info: z.object({
    balls_per_over: count,
    overs: count,
    city: z.string().optional(),
    dates: z.array(z.iso.date()).min(1),
    event: z.object({ name: z.string(), stage: z.string().optional() }).optional(),
    gender: z.enum(['male', 'female']),
    match_type: z.enum(['T20', 'ODI']),
    outcome: z.object({
      winner: z.string().optional(),
      by: z.object({ runs: count.optional(), wickets: count.optional() }).optional(),
      result: z.enum(['tie', 'no result']).optional(),
      eliminator: z.string().optional(),
      bowl_out: z.string().optional(),
      method: z.string().optional(),
    }),
    player_of_match: z.array(z.string()).optional(),
    players: z.record(z.string(), z.array(z.string())),
    season: z.union([z.string(), z.number()]).transform(String),
    teams: z.tuple([z.string(), z.string()]),
    toss: z.object({ winner: z.string(), decision: z.enum(['bat', 'field']) }),
    venue: z.string(),
  }),
  innings: z.array(inningsSchema).default([]),
});

export type SourceMatch = z.infer<typeof sourceMatchSchema>;
export type SourceInnings = SourceMatch['innings'][number];
export type SourceDelivery = SourceInnings['overs'][number]['deliveries'][number];
