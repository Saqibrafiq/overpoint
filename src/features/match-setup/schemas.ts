import { z } from 'zod';
import { areValidRules } from '@/domain/match/club-rules';
import { idSchema, optionalText, requiredText, visibilitySchema } from '@/shared/lib/schemas';

const oneOrTwo = z.union([z.literal(1), z.literal(2)]);

/** The league's rules (FR-MS-02). The limits are part of the domain. */
export const rulesSchema = z
  .object({
    oversPerInnings: z.number(),
    playersPerSide: z.number(),
    maxOversPerBowler: z.number().nullable(),
    wideRuns: oneOrTwo,
    noBallRuns: oneOrTwo,
    freeHit: z.boolean(),
    rebowlWides: z.boolean(),
    lastManStands: z.boolean(),
  })
  .refine(areValidRules);

/** What can still be corrected after the match has started. */
export const matchInfoSchema = z.object({
  opponentName: requiredText(80),
  startsAt: z.iso.datetime({ offset: true }),
  ground: optionalText(80),
  competition: optionalText(80),
  visibility: visibilitySchema,
});

const areUnique = (ids: string[]) => new Set(ids).size === ids.length;

/** Line-ups can stay incomplete until the match starts, and a team may turn up short. */
export const matchSchema = matchInfoSchema
  .extend({
    teamId: idSchema,
    rules: rulesSchema,
    /** The club's own players. */
    home: z.array(idSchema).refine(areUnique),
    /** The names of the opposition, or null for a placeholder. */
    away: z.array(optionalText(80)),
  })
  .refine(({ rules, home, away }) =>
    [home, away].every(({ length }) => length <= rules.playersPerSide),
  );

/** The first step of match setup. The server tidies the text, so here it only has to fit. */
export const detailsSchema = z.object({
  teamId: idSchema,
  opponentName: requiredText(80),
  date: z.iso.date(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  ground: z.string().max(80),
  competition: z.string().max(80),
  visibility: visibilitySchema,
});

export const tossSchema = z.object({
  winner: z.enum(['home', 'away']),
  decision: z.enum(['bat', 'bowl']),
});

export const opponentSchema = z.object({ name: optionalText(80) });

export type MatchDetails = z.infer<typeof detailsSchema>;
export type MatchInfo = z.infer<typeof matchInfoSchema>;
export type MatchSetup = z.infer<typeof matchSchema>;
