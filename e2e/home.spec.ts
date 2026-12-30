import { expect, openMenu, test } from './fixtures';

const locales = [
  { locale: 'en', title: 'Every match, explained.' },
  { locale: 'de', title: 'Jedes Spiel, erklärt.' },
];

for (const { locale, title } of locales) {
  test(`home page renders in ${locale}`, async ({ page }) => {
    await page.goto(`/${locale}`);

    await expect(page).toHaveTitle('Overpoint');
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  });
}

test('visitors can switch language and keep their filters', async ({ page, isMobile }) => {
  await page.goto('/en?format=T20');
  await openMenu(page.getByRole('button', { name: isMobile ? 'Menu' : 'Language: en' }));
  await page.getByRole('menuitemradio', { name: 'Deutsch' }).click();

  await expect(page).toHaveURL('/de?format=T20');
  await expect(page.locator('html')).toHaveAttribute('lang', 'de');
  await expect(page.getByRole('button', { name: 'Format: T20' })).toBeVisible();
});

test.describe('with a German browser', () => {
  test.use({ locale: 'de-DE' });

  test('the root URL opens the German site', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveURL('/de');
  });
});
