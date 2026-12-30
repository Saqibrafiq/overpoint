import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import { addSquad, createClub, join, newAddress } from './club';
import { expect, openMenu, test, waitForHydration } from './fixtures';

const squad = Array.from({ length: 12 }, (_, index) => `Player ${String.fromCharCode(65 + index)}`);

async function openMatches(page: Page) {
  const admin = newAddress();
  const name = `Club ${randomUUID().slice(0, 8)}`;
  await join(page, { invitation: await createClub(name, admin), address: admin });
  const clubId = /\/club\/([\w-]+)/.exec(page.url())?.[1] ?? '';
  await addSquad(clubId, squad);
  await page.getByRole('main').getByRole('link', { name: 'Matches' }).click();
  await expect(page.getByText('No matches yet')).toBeVisible();
  return { name, clubId };
}

/** Picks the first eleven, in batting order. */
async function pickTeam(page: Page) {
  for (const name of squad.slice(0, 11)) {
    await page.getByText(name, { exact: true }).click();
  }
  await expect(page.getByText('Our players: 11 of 11')).toBeVisible();
}

test('a scorer sets up a match in four steps and copies it', async ({ page, isMobile }) => {
  test.slow();
  const { name } = await openMatches(page);

  await page.getByRole('link', { name: 'New match' }).click();
  await openMenu(page.getByRole('button', { name: 'Next: rules' }));
  await expect(page.getByText('Choose a date.')).toBeVisible();
  await page.getByLabel('Opponent').fill('Northgate Foxes');
  await page.getByLabel('Date').fill('2027-05-15');
  await page.getByLabel('Start time').fill('14:00');
  await page.getByLabel('Ground').fill('Harbour Oval');
  await page.getByText('Anyone with the link').click();
  await page.getByRole('button', { name: 'Next: rules' }).click();

  await expect(page).toHaveURL(/step=rules/);
  await page.getByText('40 overs', { exact: true }).click();
  await expect(page.getByText('Each team bats for 40')).toBeVisible();
  await page.getByRole('button', { name: 'Next: players' }).click();

  await pickTeam(page);
  await expect(page.getByRole('checkbox', { name: 'Player L' })).toBeDisabled();
  if (isMobile) await page.getByRole('button', { name: 'Next: opponents' }).click();
  await page.getByText('Paste a list').click();
  await page.getByLabel('Names, one per line').fill('1. H. Brandt\n2. O. Keane');
  await page.getByRole('button', { name: 'Use 2 names' }).click();
  await expect(page.getByLabel('Opposition player 2')).toHaveValue('O. Keane');
  await page.getByRole('button', { name: 'Next: toss' }).click();

  // The list already shows it, and nothing is lost when the page is loaded again.
  await expect(page.getByRole('heading', { level: 1, name: 'Toss' })).toBeFocused();
  await page.getByRole('link', { name: 'Back to our matches' }).click();
  await page.getByRole('link', { name: 'Open: match against Northgate Foxes' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Toss' })).toBeVisible();
  await page.reload();
  const winner = page.getByRole('radio', { name });
  await waitForHydration(winner);
  await winner.check({ force: true });
  await page.getByRole('radio', { name: 'Bowl' }).check({ force: true });
  await expect(page.getByText('Northgate Foxes bat first.')).toBeVisible();
  await page.getByRole('button', { name: 'Start scoring' }).click();
  await expect(page.getByRole('heading', { name: 'Start first innings' })).toBeVisible();
  await page.getByRole('link', { name: 'Back to our matches' }).click();
  await expect(page.getByRole('heading', { name: 'Our matches' })).toBeVisible();
  const row = page.getByRole('listitem').filter({ hasText: 'Ready to start' });
  await expect(row).toContainText('15 May 2027, 14:00 · 40 overs');

  // The next match starts empty, or from the one before.
  await page.getByRole('link', { name: 'New match' }).click();
  await expect(page.getByLabel('Opponent')).toHaveValue('');
  await openMenu(page.getByRole('button', { name: 'Choose' }));
  await page.getByRole('dialog').getByRole('link', { name: 'Northgate Foxes' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByLabel('Ground')).toHaveValue('Harbour Oval');
  await expect(page.getByLabel('Opponent')).toHaveValue('');
  await page.getByLabel('Opponent').fill('Ashford Comets');
  await page.getByLabel('Date').fill('2027-05-22');
  await page.getByRole('button', { name: 'Next: rules' }).click();
  await expect(page.getByRole('radio', { name: '40 overs' })).toBeChecked();
  await page.getByRole('button', { name: 'Next: players' }).click();
  await expect(page.getByText('Our players: 11 of 11')).toBeVisible();
});

test('a club without a team is led to its teams', async ({ page }) => {
  const admin = newAddress();
  await join(page, { invitation: await createClub('Empty', admin), address: admin });
  await page.goto(`${page.url().replace(/\?.*/, '')}/matches/new`);
  await page.getByRole('link', { name: 'Go to teams' }).click();
  await expect(page.getByText('No teams yet')).toBeVisible();
});

test('matches of a club stay hidden from people outside it', async ({ page }) => {
  await page.goto(`/en/club/${randomUUID()}/matches`);
  await expect(page).toHaveURL(/\/en\/sign-in\?next=/);
});
