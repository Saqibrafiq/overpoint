import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true },
  test: {
    environment: 'jsdom',
    include: ['{src,test,data}/**/*.test.{ts,tsx}'],
    // next-intl imports next/navigation without an extension, which Node alone can't resolve.
    server: { deps: { inline: ['next-intl'] } },
    setupFiles: ['./test/setup.ts'],
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.{ts,tsx}', 'data/pipeline/*.ts'],
      exclude: [
        '**/*.test.{ts,tsx}',
        '**/*.stories.tsx',
        'src/domain/testing/**',
        'data/pipeline/testing/**',
        // The document shell needs next/font and a real browser: covered by the E2E tests.
        'src/app/**/layout.tsx',
        'src/app/fonts.ts',
      ],
      thresholds: {
        lines: 80,
        'src/domain/**': { branches: 100, functions: 100, lines: 100, statements: 100 },
      },
    },
  },
});
