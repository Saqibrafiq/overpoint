import { randomUUID } from 'node:crypto';
import type { Sql } from './database';

const rules = { oversPerInnings: 20 };
/** The device that holds every scoring lock of the fixture. */
const device = 'phone-1';

export const roles = ['admin', 'scorer', 'member'] as const;
export type Role = (typeof roles)[number];

export interface Club {
  id: string;
  team: string;
  users: Record<Role, string>;
  /** Did not agree to a public name. */
  privatePlayer: string;
  /** Agreed to a public name. */
  publicPlayer: string;
  matches: Record<'public' | 'members', string>;
}

export interface Fixture {
  ours: Club;
  theirs: Club;
  /** Signed in, but in no club. */
  outsider: string;
}

async function insertId(sql: Sql, table: string, row: Record<string, unknown>) {
  const [inserted] = await sql<{ id: string }[]>`
    insert into ${sql(table)} ${sql(row as Record<string, string>)} returning id`;
  if (!inserted) throw new Error(`Nothing was inserted into ${table}`);
  return inserted.id;
}

async function addUser(sql: Sql) {
  const id = randomUUID();
  await sql`insert into auth.users (id, email) values (${id}, ${`${id}@example.com`})`;
  return id;
}

/** A ULID that ends in the sequence number, different in every match. */
const ulid = (match: string, sequence: number) =>
  `0${match.replaceAll('-', '').slice(0, 21).toUpperCase()}${String(sequence).padStart(4, '0')}`;

/** An event as the server action inserts it. */
export const event = (match: string, sequence: number) => ({
  id: ulid(match, sequence),
  match_id: match,
  sequence,
  type: 'penalty_runs',
  version: 1,
  payload: { team: 'home', runs: 5 },
  device_id: device,
  client_created_at: '2026-06-01T12:00:00Z',
});

async function addMatch(sql: Sql, club: Omit<Club, 'matches'>, visibility: 'public' | 'members') {
  const match = await insertId(sql, 'matches', {
    club_id: club.id,
    team_id: club.team,
    opponent_name: 'Visitors',
    starts_at: '2026-06-01T11:00:00Z',
    visibility,
    rules,
  });
  const lineup = [
    { side: 'home', position: 1, player_id: club.privatePlayer, opponent_name: null },
    { side: 'home', position: 2, player_id: club.publicPlayer, opponent_name: null },
    { side: 'away', position: 1, player_id: null, opponent_name: 'Oscar Opponent' },
    { side: 'away', position: 2, player_id: null, opponent_name: null },
  ];
  await sql`insert into match_players ${sql(
    lineup.map((player) => ({ ...player, match_id: match, club_id: club.id })),
  )}`;
  await sql`insert into scoring_locks (match_id, holder_id, device_id)
    values (${match}, ${club.users.scorer}, ${device})`;
  await sql`select set_config('request.jwt.claims', ${JSON.stringify({ sub: club.users.scorer })}, true)`;
  await sql`insert into match_events ${sql(event(match, 1))}`;
  await sql`insert into reports ${sql({ match_id: match, language: 'en', state_version: 1, model: 'test', claims: [] })}`;
  return match;
}

export async function addClub(sql: Sql, name: string): Promise<Club> {
  const users = {
    admin: await addUser(sql),
    scorer: await addUser(sql),
    member: await addUser(sql),
  };
  const id = await insertId(sql, 'clubs', { name, short_name: name.slice(0, 3) });
  await sql`insert into memberships ${sql(
    roles.map((role) => ({ club_id: id, user_id: users[role], role })),
  )}`;
  await sql`insert into invitations ${sql({ club_id: id, email: 'new@example.com', role: 'member', token_hash: randomUUID() })}`;
  const team = await insertId(sql, 'teams', { club_id: id, name: '1st XI' });
  const player = { club_id: id, adult_confirmed: true };
  const privatePlayer = await insertId(sql, 'players', {
    ...player,
    user_id: users.member,
    display_name: 'Priya Private',
    initials: 'PP',
    shirt_number: 7,
  });
  const publicPlayer = await insertId(sql, 'players', {
    ...player,
    display_name: 'Paul Public',
    initials: 'PP',
    public_name_consent: true,
  });
  const club = { id, team, users, privatePlayer, publicPlayer };
  return {
    ...club,
    matches: {
      public: await addMatch(sql, club, 'public'),
      members: await addMatch(sql, club, 'members'),
    },
  };
}

export async function seed(sql: Sql): Promise<Fixture> {
  return {
    ours: await addClub(sql, 'Our Club'),
    theirs: await addClub(sql, 'Their Club'),
    outsider: await addUser(sql),
  };
}
