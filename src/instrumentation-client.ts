import * as Sentry from '@sentry/nextjs';
import { sentryOptions } from '@/shared/config/sentry';

// Read directly to keep the validation library out of the browser bundle; the build validates it.
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) Sentry.init({ ...sentryOptions, dsn });

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
