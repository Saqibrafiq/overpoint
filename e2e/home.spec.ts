import { expect, test } from './fixtures';

const locales = [
  { locale: 'en', tagline: 'Every match, explained.' },
  { locale: 'de', tagline: 'Jedes Spiel, erklärt.' },
];

for (const { locale, tagline } of locales) {
  test(`home page renders in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}`);

    await expect(page).toHaveTitle('Overpoint');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.getByText(tagline)).toBeVisible();
  });
}

test('visitors can switch language', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('link', { name: 'Deutsch' }).click();

  await expect(page).toHaveURL('/de');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.getByText('Jedes Spiel, erklärt.')).toBeVisible();
});

test.describe('with a German browser', () => {
  test.use({ locale: 'de-DE' });

  test('the root URL opens the German site', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL('/de');
  });
});
