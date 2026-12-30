import { z } from 'zod';
import { matchSummarySchema } from '@/shared/match-data/index-schema';

/** What /api/matches returns. */
export const searchResponseSchema = z.object({
  matches: z.array(matchSummarySchema),
  total: z.int().nonnegative(),
});
