import AxeBuilder from '@axe-core/playwright';
import { test as base, expect } from '@playwright/test';

/**
 * Use this `test` in every spec. After each passing test it scans the final page with axe
 * and fails on any accessibility violation.
 */
export const test = base.extend<{ axeCheck: undefined }>({
  axeCheck: [
    async ({ page }, use, testInfo) => {
      await use(undefined);
      if (testInfo.status !== testInfo.expectedStatus) return;

      const { violations } = await new AxeBuilder({ page }).analyze();
      const summary = violations.map(({ id, help, nodes }) => ({
        id,
        help,
        targets: nodes.map((node) => node.target.join(' ')),
      }));
      expect(summary, 'accessibility violations').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
