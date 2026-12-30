import { expect, openMenu, test, waitForHydration } from './fixtures';

const final = '/en/match/1181768';

test('a match opens at the first ball and plays on request', async ({ page }) => {
  await page.goto('/en');
  await page
    .getByRole('link', { name: /^Mumbai Indians v Chennai Super Kings/ })
    .first()
    .click();
  await expect(page).toHaveURL(final);
  await expect(page.getByText('Yet to bat')).toBeVisible();
  await expect(page.getByText('Mumbai Indians won by 1 run')).toBeHidden();

  await openMenu(page.getByRole('button', { name: 'Speed: 1×' }));
  await page.getByRole('menuitemradio', { name: '4×' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await expect(page.getByRole('button', { name: '0.2, 1 run' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page).toHaveURL(/\?ball=1-0\.\d$/);
});

test('a link opens its ball, and the keyboard moves on from there', async ({ page }) => {
  await page.goto(`${final}?ball=2-17.3`);
  const next = page.getByRole('button', { name: 'Next ball' });
  await waitForHydration(next);
  await expect(page.getByRole('status').filter({ hasText: '17.3:' })).toContainText('125/4');

  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(`${final}?ball=2-17.4`);
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(page).toHaveURL(`${final}?ball=2-16.6`);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Over 17' })).toBeVisible();
});

test('the last ball brings the result', async ({ page }) => {
  await page.goto(final);
  const slider = page.getByRole('slider', { name: 'Position in the match' });
  await waitForHydration(slider);
  await slider.focus();
  await page.keyboard.press('End');
  await expect(page.getByText('Mumbai Indians won by 1 run')).toBeVisible();

  await page.getByRole('radio', { name: '1st · MI' }).first().click();
  await page.getByRole('button', { name: 'Show all 20 overs' }).click();
  await expect(page.getByRole('heading', { name: 'Over 1', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: 'Bowling' }).click();
  await expect(page.getByRole('row', { name: /^JJ Bumrah/ })).toBeVisible();
});

test('a wrong ball in the link starts at the beginning', async ({ page }) => {
  await page.goto('/de/match/1144530?ball=9-99.9');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('New Zealand gegen England');
  await expect(page.getByText('Noch nicht gebattet')).toBeVisible();
});
