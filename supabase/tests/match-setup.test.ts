import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { clubRulePresets } from '@/domain/match/club-rules';
import { continueAs, done, failed, type Person, signUp, useLocalSupabase } from './browser';
import { as, conflict, db, denied, withClubs, type Sql } from './database';
import type { Club } from './fixture';

vi.mock('next/headers', async () => (await import('./browser')).nextHeaders);

const load = async () => ({
  ...(await import('@/features/match-setup/server/actions')),
  ...(await import('@/features/match-setup/server/read-matches')),
  ...(await import('@/features/match-setup/server/read-setup')),
  ...(await import('@/shared/lib/supabase/club-access')),
});

let scorer: Person;
let member: Person;
let club: string;
let team: string;
let players: string[];

const insertIds = async (table: string, rows: Record<string, unknown>[]) => {
  const inserted = await db<{ id: string }[]>`
    insert into ${db(table)} ${db(rows as Record<string, string>[])} returning id`;
  return inserted.map(({ id }) => id);
};

beforeAll(async () => {
  useLocalSupabase();
  scorer = await signUp();
  member = await signUp();
  [club = ''] = await insertIds('clubs', [{ name: 'Setup Club', short_name: 'SC' }]);
  await db`insert into memberships ${db([
    { club_id: club, user_id: scorer.id, role: 'scorer' },
    { club_id: club, user_id: member.id, role: 'member' },
  ])}`;
  [team = ''] = await insertIds('teams', [{ club_id: club, name: '1st XI' }]);
  players = await insertIds(
    'players',
    ['Ann', 'Bea', 'Cat'].map((name) => ({
      club_id: club,
      display_name: name,
      initials: name.charAt(0),
      adult_confirmed: true,
    })),
  );
}, 60_000);

afterAll(async () => {
  await db`delete from match_players where club_id = ${club}`;
  await db`delete from matches where club_id = ${club}`;
  await db`delete from clubs where id = ${club}`;
  await db`delete from auth.users where id in ${db([scorer.id, member.id])}`;
});

const setup = () => ({
  teamId: team,
  opponentName: 'Lions CC',
  startsAt: '2026-06-01T11:00:00+02:00',
  ground: 'Main ground',
  competition: '',
  visibility: 'public',
  rules: clubRulePresets.t20,
  home: players.slice(0, 2),
  away: ['Sam', null],
});

describe('scorers', () => {
  it('create a match, change it and read it back to copy it', async () => {
    const { saveMatch, saveToss, readMatch, readMatches, clubClient } = await load();
    continueAs(scorer);
    const created = await saveMatch(club, null, setup());
    if (!created.ok) throw new Error('The match was not created');
    const id = created.data;

    const changed = { ...setup(), opponentName: 'Tigers', home: players.toReversed() };
    expect(await saveMatch(club, id, changed)).toEqual({ ok: true, data: id });
    const toss = { winner: 'away', decision: 'bowl' };
    expect(await saveToss(club, id, toss)).toMatchObject(done);

    const client = await clubClient(club, 'member');
    const match = await readMatch(client, id);
    expect(match).toMatchObject({
      opponentName: 'Tigers',
      competition: null,
      rules: clubRulePresets.t20,
      toss,
      hasStarted: false,
    });
    expect(match?.home.map(({ playerId }) => playerId)).toEqual(players.toReversed());
    expect(match?.away.map(({ opponentName }) => opponentName)).toEqual(['Sam', null]);
    expect(await readMatches(client)).toMatchObject([
      { id, status: 'scheduled', oversPerInnings: 20, playersPerSide: 11, homePlayers: 3 },
    ]);
    expect(await readMatch(client, randomUUID())).toBeNull();
  });

  it('get what matches are made of', async () => {
    const { clubClient, readClubForMatches } = await load();
    continueAs(scorer);
    const client = await clubClient(club, 'member');
    expect(client.role).toBe('scorer');
    const { teams, players: squad } = await readClubForMatches(client);
    expect(teams).toEqual([{ id: team, name: '1st XI', archivedAt: null }]);
    expect(squad.map(({ displayName }) => displayName)).toEqual(['Ann', 'Bea', 'Cat']);
  });

  it('correct details and name opponents', async () => {
    const actions = await load();
    continueAs(scorer);
    const created = await actions.saveMatch(club, null, setup());
    if (!created.ok) throw new Error('The match was not created');
    const id = created.data;
    const info = { ...setup(), ground: 'Away ground', visibility: 'members' };
    expect(await actions.saveMatchInfo(club, id, info)).toMatchObject(done);

    const client = await actions.clubClient(club, 'scorer');
    const before = await actions.readMatch(client, id);
    const unnamed = before?.away[1]?.id ?? '';
    const own = before?.home[0]?.id ?? '';
    expect(await actions.renameOpponent(club, unnamed, { name: 'Kim' })).toMatchObject(done);
    expect(await actions.renameOpponent(club, own, { name: 'Kim' })).toEqual(
      failed('not-found', 'notFound'),
    );
    expect(await actions.readMatch(client, id)).toMatchObject({
      ground: 'Away ground',
      visibility: 'members',
      away: [{ opponentName: 'Sam' }, { opponentName: 'Kim' }],
    });
  });

  it('get an answer when something does not fit', async () => {
    const { saveMatch } = await load();
    continueAs(scorer);
    expect(await saveMatch(club, randomUUID(), setup())).toEqual(failed('not-found', 'notFound'));
    const invalid = failed('validation', 'validation');
    expect(await saveMatch(club, null, { ...setup(), teamId: randomUUID() })).toEqual(invalid);
    expect(await saveMatch(club, null, { ...setup(), home: [randomUUID()] })).toEqual(invalid);
  });
});

it('members look, but do not set up matches', async () => {
  const { saveMatch, saveMatchInfo, saveToss, renameOpponent } = await load();
  continueAs(member);
  const id = randomUUID();
  const toss = { winner: 'home', decision: 'bat' };
  const attempts = [
    saveMatch(club, null, setup()),
    saveMatchInfo(club, id, setup()),
    saveToss(club, id, toss),
    renameOpponent(club, id, { name: 'Kim' }),
  ];
  for (const attempt of attempts) {
    expect(await attempt).toEqual(failed('forbidden', 'notAllowed'));
  }
});

describe('the database', () => {
  const details = (ours: Club) => ({
    team_id: ours.team,
    opponent_name: 'Lions',
    starts_at: '2026-06-01T11:00:00Z',
    visibility: 'public',
    rules: {},
  });
  const save = (viewer: string | null, ours: Club, match: string | null) => (sql: Sql) =>
    as(
      sql,
      viewer,
      (api) =>
        api`select save_match(${match}, ${ours.id}, ${api.json(details(ours))}, ${[ours.publicPlayer]}::uuid[], ${['Sam']}::text[])`,
    );

  it(
    'lets only scorers and admins of the club save a match',
    withClubs(async (sql, { ours, theirs, outsider }) => {
      for (const viewer of [ours.users.member, theirs.users.admin, outsider, null]) {
        await expect(save(viewer, ours, null)(sql)).rejects.toMatchObject(denied);
      }
      for (const viewer of [ours.users.scorer, ours.users.admin]) {
        expect((await save(viewer, ours, null)(sql)).count).toBe(1);
      }
      const notTheirs = save(ours.users.admin, ours, theirs.matches.public)(sql);
      await expect(notTheirs).rejects.toMatchObject({ code: 'PT404', hint: 'match' });
    }),
  );

  it(
    'keeps the rules, the toss and the line-ups of a match that has started',
    withClubs(async (sql, { ours }) => {
      const match = ours.matches.public;
      const { scorer: user } = ours.users;
      const change = (query: string) =>
        as(sql, user, (api) => api.unsafe(`update matches set ${query} where id = '${match}'`));
      const started = conflict('match-started');

      await expect(save(user, ours, match)(sql)).rejects.toMatchObject(started);
      await expect(change(`rules = '{}'`)).rejects.toMatchObject(started);
      await expect(change(`toss = '{}'`)).rejects.toMatchObject(started);
      expect((await change(`ground = 'Elsewhere'`)).count).toBe(1);

      // A phone may already score without a connection, so the lock alone is enough.
      await sql`delete from match_events where match_id = ${match}`;
      await expect(save(user, ours, match)(sql)).rejects.toMatchObject(started);
      await sql`delete from scoring_locks where match_id = ${match}`;
      expect((await save(user, ours, match)(sql)).count).toBe(1);
      const lineup = await sql`select side from match_players where match_id = ${match}`;
      expect(lineup.count).toBe(2);
    }),
  );
});
