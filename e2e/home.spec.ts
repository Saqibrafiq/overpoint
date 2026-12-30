import { expect, test } from './fixtures';

test('home page shows the product name', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Overpoint');
  await expect(page.getByRole('heading', { level: 1, name: 'Overpoint' })).toBeVisible();
});
