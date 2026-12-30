import * as Sentry from '@sentry/nextjs';
import { env } from '@/shared/config/env';
import { sentryOptions } from '@/shared/config/sentry';

/** Runs once when the server starts, in both the Node.js and the edge runtime. */
export function register() {
  if (env.SENTRY_DSN) Sentry.init({ ...sentryOptions, dsn: env.SENTRY_DSN });
}

export const onRequestError = Sentry.captureRequestError;
