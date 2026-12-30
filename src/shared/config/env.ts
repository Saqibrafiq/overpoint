import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

function isServiceRoleToken(key: string) {
  const payload = key.split('.')[1] ?? '';
  return Buffer.from(payload, 'base64url').toString().includes('service_role');
}

/** Error reports must stay in the EU, so only DSNs of Sentry's EU region are accepted. */
const sentryDsn = z.url().regex(/^https:\/\/[^@]+@[^/]+\.ingest\.de\.sentry\.io\/\d+$/, {
  error: 'Must be a DSN from the Sentry EU region (….ingest.de.sentry.io)',
});

/** This key is sent to every browser, so a secret one must never get here. */
const publicSupabaseKey = z
  .string()
  .min(1)
  .refine((key) => !key.startsWith('sb_secret_') && !isServiceRoleToken(key), {
    error: 'Must be the publishable (anon) key, not the secret (service role) key',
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
    /** Accounts and club data. Without them, only the public matches work. */
    NEXT_PUBLIC_SUPABASE_URL: z.url().optional(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: publicSupabaseKey.optional(),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  },
  createFinalSchema: (shape) =>
    z.object(shape).refine((value) => !value.AI_PROVIDER || value.ANTHROPIC_API_KEY, {
      path: ['ANTHROPIC_API_KEY'],
      error: 'Required when AI_PROVIDER is "anthropic"',
    }),
  emptyStringAsUndefined: true,
});
