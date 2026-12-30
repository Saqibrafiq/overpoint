import { defineConfig } from 'vitest/config';

/** Access rules, tested against the local database: pnpm db:start, pnpm db:migrate, pnpm db:test. */
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ['supabase/tests/**/*.test.ts'],
    // As in vitest.config.mts: next-intl imports next/server without an extension.
    server: { deps: { inline: ['next-intl'] } },
  },
});
