import { expect, test, waitForHydration } from './fixtures';

for (const system of ['light', 'dark'] as const) {
  const other = system === 'light' ? 'dark' : 'light';

  test.describe(`with a ${system} system theme`, () => {
    test.use({ colorScheme: system });

    test('follows the system, then remembers the visitor’s choice', async ({ page }) => {
      await page.goto('/en');
      const html = page.locator('html');
      await expect(html).toHaveClass(new RegExp(`\\b${system}\\b`));

      const toggle = page.getByRole('button', { name: 'Switch between light and dark theme' });
      await waitForHydration(toggle);
      await toggle.click();
      await expect(html).toHaveClass(new RegExp(`\\b${other}\\b`));

      await page.reload();
      await expect(html).toHaveClass(new RegExp(`\\b${other}\\b`));
    });

    test('is themed before React loads, so there is no flash', async ({ page }) => {
      // Blocks every script file; only the inline theme script in the HTML can run.
      await page.route('**/*.js*', (route) => route.abort());
      await page.goto('/en');

      await expect(page.locator('html')).toHaveClass(new RegExp(`\\b${system}\\b`));
    });
  });
}
