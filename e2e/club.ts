import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import postgres from 'postgres';
import { expect, waitForHydration } from './fixtures';
import { confirm, requestLink } from './sign-in';

/** The local database. It connects on first use and lets go when it is idle. */
const db = postgres('postgresql://postgres:postgres@127.0.0.1:54322/postgres', {
  max: 1,
  idle_timeout: 1,
});

export const newAddress = () => `${randomUUID()}@example.com`;

/** Creates a club as the product owner does, and returns the invitation for its admin. */
export async function createClub(name: string, admin: string) {
  const [club] = await db<{ path: string }[]>`
    select private.create_club(${name}, 'E2E', ${admin}) as path`;
  return `/en${club?.path ?? ''}`;
}

/** Opens an invitation, signs in with the address and joins. */
export async function join(
  page: Page,
  { invitation, address }: { invitation: string; address: string },
) {
  await page.goto(invitation);
  await page.getByRole('link', { name: 'Sign in to join' }).click();
  await page.goto(await requestLink(page, address));
  await confirm(page);
  const button = page.getByRole('button', { name: 'Join the club' });
  await waitForHydration(button);
  await button.click();
  await expect(page).toHaveURL(/\/en\/club\//);
}

/** Adds teams and players, which have their own test. */
export async function addSquad(clubId: string, players: string[]) {
  await db`insert into teams (club_id, name) values (${clubId}, '1st XI')`;
  await db`insert into players ${db(
    players.map((name) => ({
      club_id: clubId,
      display_name: name,
      initials: name.charAt(0),
      adult_confirmed: true,
    })),
  )}`;
}
