import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import type { MatchEvent } from '@/domain/events/events';
import { type ClubRules, clubRulePresets } from '@/domain/match/club-rules';
import { createUlid } from '@/features/scoring/domain/ulid';
import { continueAs, type Person, signUp, useLocalSupabase } from './browser';
import { db } from './database';

vi.mock('next/headers', async () => (await import('./browser')).nextHeaders);

/** The app reads its settings when it is loaded, so that happens after they are set. */
const load = () => import('@/features/scoring');

const phone = randomUUID();
let scorer: Person;
let member: Person;
let club: string;
let match: string;
let lineups: Record<'home' | 'away', string[]>;

const insertId = async (table: string, row: object) => {
  const [inserted] = await db<{ id: string }[]>`
    insert into ${db(table)} ${db(row as Record<string, string>)} returning id`;
  return inserted?.id ?? '';
};

const toss = { winner: 'home', decision: 'bat' } as const;

/** The opposition is enough: the club's own players come from the squad, tested elsewhere. */
async function addMatch() {
  const team = await insertId('teams', { club_id: club, name: randomUUID() });
  match = await insertId('matches', {
    club_id: club,
    team_id: team,
    opponent_name: 'Lions',
    starts_at: '2026-06-01T11:00:00Z',
    visibility: 'members',
    rules: clubRulePresets.t20,
    toss,
  });
  lineups = { home: [], away: [] };
  for (const position of [1, 2, 3]) {
    const player = await insertId('players', {
      club_id: club,
      display_name: `Player ${String(position)}`,
      initials: 'P',
      adult_confirmed: true,
    });
    const place = { match_id: match, club_id: club, position };
    lineups.home.push(
      await insertId('match_players', { ...place, side: 'home', player_id: player }),
    );
    lineups.away.push(await insertId('match_players', { ...place, side: 'away' }));
  }
}

beforeAll(async () => {
  useLocalSupabase();
  scorer = await signUp();
  member = await signUp();
  club = await insertId('clubs', { name: 'Sync Club', short_name: 'SYN' });
  await db`insert into memberships ${db([
    { club_id: club, user_id: scorer.id, role: 'scorer' },
    { club_id: club, user_id: member.id, role: 'member' },
  ])}`;
}, 60_000);

afterAll(async () => {
  const matches = db`select id from matches where club_id = ${club}`;
  await db`delete from match_events where match_id in (${matches})`;
  await db`delete from scoring_locks where match_id in (${matches})`;
  await db`delete from match_players where club_id = ${club}`;
  await db`delete from matches where club_id = ${club}`;
  await db`delete from clubs where id = ${club}`;
  await db`delete from auth.users where id in ${db([scorer.id, member.id])}`;
});

const post = (body: unknown) =>
  new Request('http://localhost:3000', { method: 'POST', body: JSON.stringify(body) });

const answerOf = async (response: Response) => ({
  status: response.status,
  body: (await response.json()) as unknown,
});

const takeLock = async (deviceId: string, lastSequence: number) =>
  answerOf(await (await load()).lockResponse(match, post({ deviceId, lastSequence })));

const store = async (events: unknown[], deviceId = phone) =>
  answerOf(await (await load()).storeResponse(match, post({ deviceId, events })));

const readEvents = async (id = match) => answerOf(await (await load()).eventsResponse(id));

type Draft = Pick<MatchEvent, 'type' | 'payload'>;

const recorded = (sequence: number, draft: Draft) => ({
  event: { ...draft, id: createUlid(), sequence, version: 1 },
  recordedAt: '2026-06-01T12:00:00.000Z',
});

const started = (rules: ClubRules = clubRulePresets.t20) =>
  recorded(1, { type: 'match_started', payload: { rules, lineups, toss } });

function opening() {
  const [striker = '', nonStriker = ''] = lineups.home;
  const bowler = lineups.away[2] ?? '';
  const delivery = { batter: striker, nonStriker, bowler, extras: {}, dismissals: [] };
  return {
    innings: recorded(2, {
      type: 'innings_started',
      payload: { batting: 'home', striker, nonStriker, bowler },
    }),
    single: (sequence: number, change = {}) =>
      recorded(sequence, {
        type: 'delivery_recorded',
        payload: { delivery: { ...delivery, batterRuns: 1, ...change } },
      }),
  };
}

const statusOf = async () => {
  const [row] = await db<{ status: string }[]>`select status from matches where id = ${match}`;
  return row?.status;
};

const ok = (status: string) => ({ status: 200, body: { status } });

it('stores a match as it is scored, and gives it to the next phone', async () => {
  await addMatch();
  continueAs(scorer);
  expect(await takeLock(phone, 0)).toEqual(ok('taken'));
  const { innings, single } = opening();
  const events = [started(), innings, single(3)];
  expect(await store(events)).toEqual(ok('stored'));
  expect(await statusOf()).toBe('live');

  // Sent again after a lost answer, together with a new event.
  const end = recorded(4, { type: 'match_ended', payload: { winner: null } });
  expect(await store([...events, end])).toEqual(ok('stored'));
  expect(await store([end])).toEqual(ok('stored'));
  expect(await statusOf()).toBe('abandoned');

  const { body } = await readEvents();
  expect(body).toMatchObject({
    lockedBy: phone,
    events: [...events, end].map(({ event }) => ({ event })),
  });

  const other = randomUUID();
  expect(await takeLock(other, 3)).toEqual(ok('behind'));
  expect(await takeLock(other, 4)).toEqual(ok('taken'));
  const undo = recorded(5, { type: 'delivery_undone', payload: { eventId: end.event.id } });
  expect(await store([undo])).toEqual(ok('lock-lost'));
  expect(await store([undo], other)).toEqual(ok('stored'));
  expect(await statusOf()).toBe('live');
});

it('says which event comes next', async () => {
  await addMatch();
  continueAs(scorer);
  await takeLock(phone, 0);
  const answer = await store([opening().single(3)]);
  expect(answer).toEqual({ status: 200, body: { status: 'out-of-order', expected: 1 } });
});

it('refuses what can not have happened, and stores nothing of it', async () => {
  await addMatch();
  continueAs(scorer);
  await takeLock(phone, 0);
  const { innings, single } = opening();
  const attempts = [
    [started(clubRulePresets.overs40)],
    [started(), innings, single(3, { bowler: lineups.home[2] })],
    [started(), { ...innings, event: { ...innings.event, type: 'streaker' } }],
    [],
  ];
  for (const events of attempts) {
    expect(await store(events)).toEqual({ status: 400, body: null });
  }
  expect(await readEvents()).toMatchObject({ body: { events: [] } });
});

it('reads a match with more events than the database returns at once', async () => {
  await addMatch();
  const count = 1100;
  // The trigger asks who is sending. This is the database owner, preparing the test.
  await db.begin(async (sql) => {
    await sql`set local session_replication_role = replica`;
    await sql`insert into match_events ${sql(
      Array.from({ length: count }, (_, index) => ({
        id: createUlid(),
        match_id: match,
        sequence: index + 1,
        type: 'penalty_runs',
        version: 1,
        payload: { team: 'home', runs: 5 } as never,
        device_id: phone,
        client_created_at: '2026-06-01T12:00:00Z',
      })),
    )}`;
  });
  continueAs(member);
  const { body } = await readEvents();
  expect((body as { events: unknown[] }).events).toHaveLength(count);
});

it('is only for scorers of the club', async () => {
  await addMatch();
  continueAs(member);
  expect(await takeLock(phone, 0)).toEqual({ status: 403, body: null });
  expect(await store([started()])).toEqual({ status: 403, body: null });
  continueAs(null);
  expect(await store([started()])).toEqual({ status: 401, body: null });
  continueAs(scorer);
  expect((await readEvents('not-an-id')).status).toBe(400);
});
