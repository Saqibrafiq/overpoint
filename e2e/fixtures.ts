import AxeBuilder from '@axe-core/playwright';
import { test as base, expect, type Locator, type Page } from '@playwright/test';

/** Waits for updates and fades to finish: a half-faded text has too little contrast. */
async function waitUntilSettled(page: Page) {
  await expect(page.locator('[aria-busy=true]:visible')).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              ({ playState, effect }) =>
                playState === 'running' && effect?.getComputedTiming().endTime !== Infinity,
            ).length,
      ),
    )
    .toBe(0);
}

/**
 * Use this `test` in every spec. After each passing test it scans the final page with axe
 * and fails on any accessibility violation.
 */
export const test = base.extend<{ axeCheck: undefined }>({
  axeCheck: [
    async ({ page }, use, testInfo) => {
      await use(undefined);
      if (testInfo.status !== testInfo.expectedStatus) return;

      // Next.js swaps the title for a moment during a navigation. It must always come back.
      await expect(page).toHaveTitle(/\S/);
      await waitUntilSettled(page);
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

/** Clicks something once React can react to it. */
export async function openMenu(trigger: Locator) {
  await waitForHydration(trigger);
  await trigger.click();
}

export { expect };
