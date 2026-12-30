import { describe, expect, it } from 'vitest';
import { as, conflict, denied, withClubs, type Sql } from './database';
import { roles, type Club, type Fixture, type Role } from './fixture';

/** Runs a write and tells whether it changed something. */
async function works(
  sql: Sql,
  viewer: string | null,
  write: (api: Sql) => Promise<{ count: number }>,
) {
  try {
    return (await as(sql, viewer, write)).count > 0;
  } catch (error) {
    expect(error).toMatchObject(denied);
    return false;
  }
}

type Write = (api: Sql, club: Club) => Promise<{ count: number }>;

const newPlayer = (club: Club) => ({
  club_id: club.id,
  display_name: 'New Player',
  initials: 'NP',
  adult_confirmed: true,
});
const newMatch = (club: Club) => ({
  club_id: club.id,
  team_id: club.team,
  opponent_name: 'Visitors',
  starts_at: '2026-07-01T11:00:00Z',
  visibility: 'public',
  rules: {},
});
const substitute = (club: Club) => ({
  match_id: club.matches.public,
  club_id: club.id,
  side: 'away',
  position: 12,
});

const writes: Record<string, { allowed: Role[]; write: Write }> = {
  'update the club': {
    allowed: ['admin'],
    write: (api, club) => api`update clubs set name = 'New' where id = ${club.id}`,
  },
  'change a role': {
    allowed: ['admin'],
    write: (api, club) =>
      api`update memberships set role = 'admin' where club_id = ${club.id} and role = 'member'`,
  },
  'remove another member': {
    allowed: ['admin'],
    write: (api, club) =>
      api`delete from memberships where club_id = ${club.id} and user_id <> auth.uid() and role <> 'admin'`,
  },
  'invite someone': {
    allowed: ['admin'],
    write: (api, club) =>
      api`insert into invitations ${api({ club_id: club.id, email: 'a@example.com', role: 'member', token_hash: 'hash' })}`,
  },
  'revoke an invitation': {
    allowed: ['admin'],
    write: (api, club) => api`update invitations set revoked_at = now() where club_id = ${club.id}`,
  },
  'add a team': {
    allowed: ['admin'],
    write: (api, club) => api`insert into teams ${api({ club_id: club.id, name: '2nd XI' })}`,
  },
  'archive a team': {
    allowed: ['admin'],
    write: (api, club) => api`update teams set archived_at = now() where club_id = ${club.id}`,
  },
  'add a player': {
    allowed: ['admin'],
    write: (api, club) => api`insert into players ${api(newPlayer(club))}`,
  },
  'rename a player': {
    allowed: ['admin'],
    write: (api, club) => api`update players set display_name = 'New' where club_id = ${club.id}`,
  },
  'create a match': {
    allowed: ['admin', 'scorer'],
    write: (api, club) => api`insert into matches ${api(newMatch(club))}`,
  },
  'update a match': {
    allowed: ['admin', 'scorer'],
    write: (api, club) => api`update matches set status = 'live' where club_id = ${club.id}`,
  },
  'add someone to a match': {
    allowed: ['admin', 'scorer'],
    write: (api, club) => api`insert into match_players ${api(substitute(club))}`,
  },
  'rename an opponent': {
    allowed: ['admin', 'scorer'],
    write: (api, club) =>
      api`update match_players set opponent_name = 'Omar' where club_id = ${club.id} and side = 'away'`,
  },
};

const people = [...roles, 'admin of another club', 'outsider', 'visitor'] as const;

function userOf(person: (typeof people)[number], { ours, theirs, outsider }: Fixture) {
  if (person === 'visitor') return null;
  if (person === 'outsider') return outsider;
  return person === 'admin of another club' ? theirs.users.admin : ours.users[person];
}

const cases = Object.entries(writes).flatMap(([what, { allowed, write }]) =>
  people.map((person) => ({
    what,
    write,
    person,
    result: allowed.some((role) => role === person) ? 'can' : 'cannot',
  })),
);

describe('writing', () => {
  it.each(cases)('$person $result $what', ({ write, person, result }) =>
    withClubs(async (sql, fixture) => {
      const done = await works(sql, userOf(person, fixture), (api) => write(api, fixture.ours));
      expect(done).toBe(result === 'can');
    })(),
  );

  it.each<[string, Write]>([
    ['create a club', (api) => api`insert into clubs ${api({ name: 'New', short_name: 'N' })}`],
    [
      'join a club',
      (api, club) =>
        api`insert into memberships ${api({ club_id: club.id, user_id: club.users.admin, role: 'admin' })}`,
    ],
    ['extend an invitation', (api) => api`update invitations set expires_at = now()`],
    ['set consent directly', (api) => api`update players set public_name_consent = true`],
    ['move a match to another club', (api) => api`update matches set club_id = gen_random_uuid()`],
    ['delete a match', (api) => api`delete from matches`],
    ['delete a player', (api) => api`delete from players`],
    ['change an event', (api) => api`update match_events set payload = '{}'`],
    ['delete an event', (api) => api`delete from match_events`],
    ['change the lock directly', (api) => api`update scoring_locks set device_id = 'mine'`],
    ['write a report', (api) => api`delete from reports`],
  ])('not even admins can %s', (_, write) =>
    withClubs(async (sql, { ours }) => {
      expect(await works(sql, ours.users.admin, (api) => write(api, ours))).toBe(false);
    })(),
  );

  it.each(['update match_events set sequence = 9', 'delete from match_events'])(
    'the server cannot %s',
    (query) =>
      withClubs(async (sql) => {
        const write = sql.savepoint(async (api) => {
          await api`set local role service_role`;
          await api.unsafe(query);
        });
        await expect(write).rejects.toMatchObject(denied);
      })(),
  );

  it(
    'keeps teams and players of another club out of a match',
    withClubs(async (sql, { ours, theirs }) => {
      const admin = ours.users.admin;
      const foreignKey = { code: '23503' };
      const match = { ...newMatch(ours), team_id: theirs.team };
      await expect(
        as(sql, admin, (api) => api`insert into matches ${api(match)}`),
      ).rejects.toMatchObject(foreignKey);
      const player = { ...substitute(ours), side: 'home', player_id: theirs.publicPlayer };
      await expect(
        as(sql, admin, (api) => api`insert into match_players ${api(player)}`),
      ).rejects.toMatchObject(foreignKey);
      const other = { ...substitute(ours), match_id: theirs.matches.public };
      await expect(
        as(sql, admin, (api) => api`insert into match_players ${api(other)}`),
      ).rejects.toMatchObject(foreignKey);
    }),
  );

  it(
    'removes players only from matches without events',
    withClubs(async (sql, { ours }) => {
      const remove = () =>
        works(
          sql,
          ours.users.scorer,
          (api) => api`delete from match_players where match_id = ${ours.matches.public}`,
        );
      expect(await remove()).toBe(false);
      await sql`delete from match_events where match_id = ${ours.matches.public}`;
      expect(await remove()).toBe(true);
    }),
  );
});

describe('the last admin', () => {
  it.each([
    ['leave', 'delete from memberships where user_id = auth.uid()'],
    ['step down', `update memberships set role = 'member' where user_id = auth.uid()`],
  ])('cannot %s', (_, query) =>
    withClubs(async (sql, { ours }) => {
      const { admin, member } = ours.users;
      await expect(as(sql, admin, (api) => api.unsafe(query))).rejects.toMatchObject(
        conflict('last-admin'),
      );
      await sql`update memberships set role = 'admin' where user_id = ${member}`;
      expect((await as(sql, admin, (api) => api.unsafe(query))).count).toBe(1);
    })(),
  );

  it(
    'cannot delete their account, but a club can be deleted with its admin',
    withClubs(async (sql, { ours }) => {
      const removeUser = sql.savepoint(
        (inner) => inner`delete from auth.users where id = ${ours.users.admin}`,
      );
      await expect(removeUser).rejects.toMatchObject(conflict('last-admin'));
      const [empty] = await sql<
        { id: string }[]
      >`insert into clubs ${sql({ name: 'Empty', short_name: 'E' })} returning id`;
      await sql`insert into memberships ${sql({ club_id: empty?.id ?? '', user_id: ours.users.admin, role: 'admin' })}`;
      expect((await sql`delete from clubs where id = ${empty?.id ?? ''}`).count).toBe(1);
    }),
  );
});

describe('consent', () => {
  it.each([
    ['admin', true],
    ['member', true],
    ['scorer', false],
    ['admin of another club', false],
    ['visitor', false],
  ] as const)('a player linked to the member: %s may change it: %s', (person, allowed) =>
    withClubs(async (sql, fixture) => {
      const viewer = userOf(person, fixture);
      const player = fixture.ours.privatePlayer;
      const change = as(sql, viewer, (api) => api`select set_name_consent(${player}, true)`);
      if (!allowed) return expect(change).rejects.toMatchObject(denied);
      await change;
      const [row] = await sql`
        select public_name_consent, consent_recorded_by, consent_changed_at is not null as dated
        from players where id = ${player}`;
      expect(row).toEqual({ public_name_consent: true, consent_recorded_by: viewer, dated: true });
    })(),
  );
});
