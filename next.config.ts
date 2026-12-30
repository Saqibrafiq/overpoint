import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { env } from './src/shared/config/env';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The server reads match data from disk, which the deployment would otherwise leave out.
  outputFileTracingIncludes: {
    '/**': ['./public/data/index.json'],
    '/[[]locale[]]/match/[[]id[]]': ['./public/data/matches/*.json'],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin('./src/shared/i18n/request.ts');
const { SENTRY_AUTH_TOKEN: authToken, SENTRY_ORG: org, SENTRY_PROJECT: project } = env;
const canUpload = Boolean(authToken && org && project);

export default withSentryConfig(withNextIntl(nextConfig), {
  ...(authToken && { authToken }),
  ...(org && { org }),
  project,
  // Source maps go to Sentry and are then deleted, so they are never public.
  sourcemaps: { upload: canUpload, injectDebugIds: canUpload, delete: true },
  telemetry: false,
  silent: true,
});
