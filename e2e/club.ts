import { randomUUID } from 'node:crypto';
import type { Page } from '@playwright/test';
import postgres from 'postgres';
import { clubRulePresets } from '../src/domain/match/club-rules';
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

/** A match that is ready to score: five overs, six players a side, and the home team bats. */
export async function addMatch(clubId: string) {
  const rules = { ...clubRulePresets.t20, oversPerInnings: 5, playersPerSide: 6 };
  const toss = { winner: 'home', decision: 'bat' };
  const [match] = await db<{ id: string }[]>`
    insert into matches (club_id, team_id, opponent_name, starts_at, visibility, rules, toss)
    select ${clubId}, id, 'Northgate Foxes', now(), 'members', ${db.json(rules)}, ${db.json(toss)}
    from teams where club_id = ${clubId} limit 1 returning id`;
  const id = match?.id ?? '';
  await db`
    insert into match_players (match_id, club_id, side, player_id, position)
    select ${id}, ${clubId}, 'home', id, row_number() over (order by display_name)
    from players where club_id = ${clubId} order by display_name limit 6`;
  await db`
    insert into match_players (match_id, club_id, side, opponent_name, position)
    select ${id}, ${clubId}, 'away', 'Fox ' || number, number from generate_series(1, 6) as number`;
  return id;
}

/** What the server has of a match, in order. */
export const readEvents = (matchId: string) =>
  db<{ id: string; sequence: number; type: string }[]>`
    select id, sequence, type from match_events where match_id = ${matchId} order by sequence`;
