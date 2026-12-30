import { defineConfig, devices } from '@playwright/test';

const port = 3100;
const baseURL = `http://localhost:${String(port)}`;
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
    env: { ENABLE_TEST_ROUTES: 'true' },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
