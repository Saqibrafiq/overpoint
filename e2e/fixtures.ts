import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Locator } from '@playwright/test';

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

/**
 * Waits until React has attached its event handlers to a server-rendered element.
 * Tests click faster than people do, and an earlier click would be lost.
 */
export async function waitForHydration(locator: Locator) {
  await expect
    .poll(() =>
      locator.evaluate((element) =>
        Object.keys(element).some((key) => key.startsWith('__reactProps')),
      ),
    )
    .toBe(true);
}

export { expect };
