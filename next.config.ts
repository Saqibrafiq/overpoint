import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import './src/shared/config/env';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default createNextIntlPlugin('./src/shared/i18n/request.ts')(nextConfig);
