import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

/** Error reports must stay in the EU, so only DSNs of Sentry's EU region are accepted. */
const sentryDsn = z.url().regex(/^https:\/\/[^@]+@[^/]+\.ingest\.de\.sentry\.io\/\d+$/, {
  error: 'Must be a DSN from the Sentry EU region (….ingest.de.sentry.io)',
});

/** The only place that reads environment variables. Imported by next.config.ts, so bad values stop the build. */
export const env = createEnv({
  server: {
    AI_PROVIDER: z.enum(['anthropic']).optional(),
    ANTHROPIC_API_KEY: z.string().min(1).optional(),
    RATE_LIMIT_REPORTS_PER_DAY: z.coerce.number().int().positive().default(10),
    SENTRY_DSN: sentryDsn.optional(),
    /** Build only: uploads source maps when all three are set. */
    SENTRY_AUTH_TOKEN: z.string().min(1).optional(),
    SENTRY_ORG: z.string().min(1).optional(),
    SENTRY_PROJECT: z.string().min(1).optional(),
    /** Adds the pages that E2E tests use to trigger errors. Never set it in production. */
    ENABLE_TEST_ROUTES: z.stringbool().default(false),
  },
  client: {
    NEXT_PUBLIC_SENTRY_DSN: sentryDsn.optional(),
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
