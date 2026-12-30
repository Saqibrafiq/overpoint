import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

/** The only place that reads environment variables. Imported by next.config.ts, so bad values stop the build. */
export const env = createEnv({
  server: {
    AI_PROVIDER: z.enum(['anthropic']).optional(),
    ANTHROPIC_API_KEY: z.string().min(1).optional(),
    RATE_LIMIT_REPORTS_PER_DAY: z.coerce.number().int().positive().default(10),
    SENTRY_DSN: z.url().optional(),
  },
  client: {
    NEXT_PUBLIC_SENTRY_DSN: z.url().optional(),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
  },
  createFinalSchema: (shape) =>
    z.object(shape).refine((value) => !value.AI_PROVIDER || value.ANTHROPIC_API_KEY, {
      path: ['ANTHROPIC_API_KEY'],
      error: 'Required when AI_PROVIDER is "anthropic"',
    }),
  emptyStringAsUndefined: true,
});
