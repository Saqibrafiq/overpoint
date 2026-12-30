import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import postgres from 'postgres';
import { expect, openMenu, test, waitForHydration } from './fixtures';
import { confirm, requestLink } from './sign-in';

const newAddress = () => `${randomUUID()}@example.com`;

/** Creates a club as the product owner does, and returns the invitation for its admin. */
async function createClub(name: string, admin: string) {
  const db = postgres('postgresql://postgres:postgres@127.0.0.1:54322/postgres');
  try {
    const [club] = await db<{ path: string }[]>`
      select private.create_club(${name}, 'E2E', ${admin}) as path`;
    return `/en${club?.path ?? ''}`;
  } finally {
    await db.end();
  }
}

/** Opens an invitation, signs in with the address and joins. */
async function join(page: Page, { invitation, address }: { invitation: string; address: string }) {
  await page.goto(invitation);
  await page.getByRole('link', { name: 'Sign in to join' }).click();
  await page.goto(await requestLink(page, address));
  await confirm(page);
  const button = page.getByRole('button', { name: 'Join the club' });
  await waitForHydration(button);
  await button.click();
  await expect(page).toHaveURL(/\/en\/club\//);
}

test('an admin sets up the club and invites a member', async ({ page, browser }) => {
  test.slow();
  const name = `Club ${randomUUID().slice(0, 8)}`;
  const admin = newAddress();
  await join(page, { invitation: await createClub(name, admin), address: admin });
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();

  // A player, whose age has to be confirmed.
  await openMenu(page.getByRole('button', { name: 'Add player' }));
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name').fill('Priya Sharma');
  await dialog.getByLabel('Shirt number').fill('7');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog.getByText('Please confirm the age')).toBeVisible();
  await dialog.getByLabel('This player is 18 or older').check();
  await dialog.getByRole('button', { name: 'Save' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('listitem').filter({ hasText: 'Priya Sharma' })).toBeVisible();

  // Their name is public only after they agree.
  await page.getByRole('button', { name: 'Edit Priya Sharma' }).click();
  await expect(dialog.getByText('Otherwise the public sees “PS 7”')).toBeVisible();
  await dialog.getByRole('switch').click();
  await expect(dialog.getByRole('switch')).toBeChecked();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByText('Name is public')).toBeVisible();

  // A team, archived and brought back.
  await page.getByRole('tab', { name: 'Teams' }).click();
  await page.getByRole('button', { name: 'Add team' }).click();
  await dialog.getByLabel('Team name').fill('1st XI');
  await dialog.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Edit 1st XI' }).click();
  await dialog.getByRole('button', { name: 'Archive' }).click();
  await expect(page.getByText('No teams yet')).toBeVisible();
  await page.getByRole('button', { name: 'Archived (1)' }).click();
  await page.getByRole('button', { name: 'Edit 1st XI' }).click();
  await dialog.getByRole('button', { name: 'Restore' }).click();
  await expect(page.getByRole('button', { name: 'Archived (1)' })).toBeHidden();
  await expect(page.getByText('1st XI', { exact: true })).toBeVisible();

  // An invitation. The tab is in the address, so a reload stays on it.
  await page.getByRole('tab', { name: 'Members' }).click();
  await expect(page).toHaveURL(/tab=members/);
  await page.getByRole('button', { name: 'Invite' }).click();
  const member = newAddress();
  await dialog.getByLabel('Their email').fill(member);
  await dialog.getByRole('button', { name: 'Create link' }).click();
  const link = dialog.getByLabel('Invitation link');
  await expect(link).toBeFocused();
  const invitation = await link.inputValue();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(page.getByText(member)).toBeVisible();

  const context = await browser.newContext();
  const memberPage = await context.newPage();
  await join(memberPage, { invitation, address: member });
  await expect(memberPage.getByText('Priya Sharma')).toBeVisible();
  await expect(memberPage.getByRole('button', { name: 'Add player' })).toBeHidden();
  await expect(memberPage.getByRole('tab')).toHaveText(['Players', 'Teams']);
  await memberPage.goto('/en/account');
  await expect(memberPage.getByRole('link', { name })).toBeVisible();
  await context.close();

  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: member })).toContainText('Member');
  await expect(page.getByText('Open invitations')).toBeHidden();
  await openMenu(page.getByRole('button', { name: `Edit ${admin}` }));
  await dialog.getByRole('button', { name: 'Leave club' }).click();
  await expect(dialog.getByText('You’re the only admin')).toBeVisible();
});

test('a club stays hidden from people outside it', async ({ page }) => {
  const address = `/en/club/${randomUUID()}`;
  await page.goto(address);
  await expect(page).toHaveURL(/\/en\/sign-in\?next=/);
  await page.goto(await requestLink(page, newAddress()));
  await confirm(page);
  await expect(page).toHaveURL(new RegExp(`${address}$`));
  await expect(page.getByRole('heading', { name: 'This page left the chart' })).toBeVisible();
});

test('a wrong invitation link says what to do', async ({ page }) => {
  await page.goto('/en/invitation?token=wrong');
  await expect(page.getByRole('heading', { name: 'This invitation is over' })).toBeVisible();
});
