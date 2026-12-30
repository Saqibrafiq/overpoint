import { expect, openMenu, test } from './fixtures';

test('filters narrow the list and stay in the URL', async ({ page }) => {
  await page.goto('/en');
  await openMenu(page.getByRole('button', { name: 'Competition', exact: true }));
  await page.getByRole('combobox', { name: 'Competition' }).fill('indian prem');
  await page.getByRole('option', { name: 'Indian Premier League' }).click();
  await page.getByRole('button', { name: 'Season', exact: true }).click();
  await page.getByRole('option', { name: '2019', exact: true }).click();

  await expect(page).toHaveURL('/en?competition=Indian+Premier+League&season=2019');
  await expect(page.getByText('60 results')).toBeVisible();

  await page.reload();
  await expect(page.getByText('60 results')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Season', exact: true })).toBeVisible();
});

test('filtering does not animate the page, which would swallow clicks', async ({ page }) => {
  await page.addInitScript(() => {
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = (options) => {
      document.documentElement.dataset.animated = 'true';
      return start(options);
    };
  });
  await page.goto('/en');
  await openMenu(page.getByRole('button', { name: 'Format', exact: true }));
  await page.getByRole('option', { name: 'T20' }).click();
  await expect(page).toHaveURL('/en?format=T20');
  await expect(page.locator('[aria-busy=true]')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-animated');
});

test('the list grows on request', async ({ page }) => {
  await page.goto('/en?result=tie');
  const matches = page.locator('#matches').getByRole('link');
  await expect(matches).toHaveCount(20);
  await openMenu(page.getByRole('button', { name: 'Load 20 more' }));
  await expect(matches).toHaveCount(40);
});

test('the keyboard is enough to search and open a match', async ({ page }) => {
  await page.goto('/en');
  const field = page.getByRole('button', { name: 'Search teams, competitions, venues' });
  await openMenu(field);
  await page.keyboard.press('Escape');
  await expect(field).toBeFocused();

  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('lords world cup 2019 new zealand');
  await expect(page.getByRole('option', { name: /^New Zealand v England/ })).toBeVisible();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL('/en/match/1144530');
  await expect(
    page.getByRole('heading', { level: 1, name: 'New Zealand v England' }),
  ).toBeVisible();
});

test('a spelling mistake leads to a suggestion', async ({ page }) => {
  await page.goto('/en?q=pakistn');
  await openMenu(page.getByRole('button', { name: 'Search “Pakistan”' }));

  await expect(page).toHaveURL('/en?q=Pakistan');
  await expect(page.locator('#matches').getByRole('link').first()).toBeVisible();
});

test('quick filters and featured matches lead on', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('link', { name: 'Big chases' }).click();
  await expect(page).toHaveURL('/en?result=chase#matches');
  await expect(page.getByRole('button', { name: 'Result: Big chase' })).toBeVisible();

  await page
    .getByRole('link', { name: /England won the super over/ })
    .first()
    .click();
  await expect(page).toHaveURL('/en/match/1144530');
});
