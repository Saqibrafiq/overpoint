import { defineConfig, devices } from '@playwright/test';
import { readLocalSupabase } from './test/local-supabase';

const port = 3100;
const baseURL = `http://localhost:${String(port)}`;
// Every test process loads this file, but only the first one starts the app.
const isFirstProcess = process.env.TEST_WORKER_INDEX === undefined;
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: './e2e',
  outputDir: './reports/e2e-results',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: [['list'], ['html', { outputFolder: './reports/e2e', open: 'never' }]],
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: devices['Desktop Chrome'] },
    { name: 'iphone', use: devices['iPhone 15'] },
    { name: 'android', use: devices['Pixel 7'] },
  ],
  webServer: {
    // Tests run against the production build, as users get it.
    command: `pnpm build && pnpm start --port ${String(port)}`,
    url: baseURL,
    env: { ENABLE_TEST_ROUTES: 'true', ...(isFirstProcess && readLocalSupabase()) },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
