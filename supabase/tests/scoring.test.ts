import { describe, expect, it } from 'vitest';
import { as, become, conflict, db, denied, withClubs, type Sql } from './database';
import { addClub, event } from './fixture';

const store = (api: Sql, ...events: ReturnType<typeof event>[]) =>
  api`insert into match_events ${api(events)} on conflict (id) do nothing`;

const takeLock = (api: Sql, match: string, latest: number) =>
  api`select take_scoring_lock(${match}, 'phone-2', ${latest})`;

describe('storing events', () => {
  it(
    'accepts the next events from the device with the lock, and records who sent them',
    withClubs(async (sql, { ours }) => {
      const match = ours.matches.members;
      await as(sql, ours.users.scorer, (api) => store(api, event(match, 2), event(match, 3)));
      const rows =
        await sql`select sequence, created_by from match_events where match_id = ${match} order by sequence`;
      expect(rows).toEqual(
        [1, 2, 3].map((sequence) => ({ sequence, created_by: ours.users.scorer })),
      );
    }),
  );

  it(
    'stores an event once, however often it is sent',
    withClubs(async (sql, { ours }) => {
      const match = ours.matches.public;
      const again = await as(sql, ours.users.scorer, (api) =>
        store(api, event(match, 1), event(match, 2)),
      );
      expect(again.count).toBe(1);
    }),
  );

  it.each([3, 1])('refuses number %i when 2 is next, and says so', (sequence) =>
    withClubs(async (sql, { ours }) => {
      const wrong = {
        ...event(ours.matches.public, sequence),
        id: event(ours.matches.public, 9).id,
      };
      const stored = as(sql, ours.users.scorer, (api) => store(api, wrong));
      await expect(stored).rejects.toMatchObject({ ...conflict('sequence'), detail: '2' });
    })(),
  );

  it(
    'refuses other devices and people without the lock',
    withClubs(async (sql, { ours }) => {
      const next = event(ours.matches.public, 2);
      const otherDevice = as(sql, ours.users.scorer, (api) =>
        store(api, { ...next, device_id: 'phone-2' }),
      );
      await expect(otherDevice).rejects.toMatchObject(conflict('lock'));
      const otherPerson = as(sql, ours.users.admin, (api) => store(api, next));
      await expect(otherPerson).rejects.toMatchObject(conflict('lock'));
    }),
  );

  it(
    'refuses everyone who may not score, also a scorer who lost the role',
    withClubs(async (sql, { ours, theirs, outsider }) => {
      await sql`update memberships set role = 'member' where user_id = ${ours.users.scorer}`;
      const { member, scorer } = ours.users;
      for (const viewer of [scorer, member, theirs.users.scorer, outsider, null]) {
        const stored = as(sql, viewer, (api) => store(api, event(ours.matches.public, 2)));
        await expect(stored).rejects.toMatchObject(denied);
      }
    }),
  );

  it(
    'cannot be signed with another name',
    withClubs(async (sql, { ours }) => {
      const forged = { ...event(ours.matches.public, 2), created_by: ours.users.admin };
      await expect(as(sql, ours.users.scorer, (api) => store(api, forged))).rejects.toMatchObject(
        denied,
      );
    }),
  );

  it(
    'keeps the events of a scorer who deleted their account',
    withClubs(async (sql, { ours }) => {
      await sql`delete from auth.users where id = ${ours.users.scorer}`;
      const rows =
        await sql`select created_by from match_events where match_id = ${ours.matches.public}`;
      expect(rows).toEqual([{ created_by: null }]);
    }),
  );
});

describe('the scoring lock', () => {
  it(
    'moves to another scorer, and the old device becomes read-only',
    withClubs(async (sql, { ours }) => {
      const match = ours.matches.public;
      await as(sql, ours.users.admin, (api) => takeLock(api, match, 1));
      const next = event(match, 2);
      await expect(as(sql, ours.users.scorer, (api) => store(api, next))).rejects.toMatchObject(
        conflict('lock'),
      );
      const stored = await as(sql, ours.users.admin, (api) =>
        store(api, { ...next, device_id: 'phone-2' }),
      );
      expect(stored.count).toBe(1);
    }),
  );

  it(
    'needs all events first',
    withClubs(async (sql, { ours }) => {
      const taken = as(sql, ours.users.admin, (api) => takeLock(api, ours.matches.public, 0));
      await expect(taken).rejects.toMatchObject({ ...conflict('sequence'), detail: '1' });
    }),
  );

  it(
    'is only for scorers of the club',
    withClubs(async (sql, { ours, theirs, outsider }) => {
      for (const viewer of [ours.users.member, theirs.users.admin, outsider, null]) {
        const taken = as(sql, viewer, (api) => takeLock(api, ours.matches.public, 1));
        await expect(taken).rejects.toMatchObject(denied);
      }
    }),
  );

  it(
    'can be given back before the first ball, by the device that holds it',
    withClubs(async (sql, { ours, theirs, outsider }) => {
      const match = ours.matches.public;
      const release = (viewer: string | null, device: string) =>
        as(sql, viewer, async (api) => {
          const [row] = await api`select release_scoring_lock(${match}, ${device}) as released`;
          return row?.released as boolean;
        });
      const { scorer, admin } = ours.users;
      await expect(release(scorer, 'phone-1')).rejects.toMatchObject(conflict('match-started'));

      await sql`delete from match_events where match_id = ${match}`;
      expect(await release(scorer, 'phone-2')).toBe(false);
      for (const viewer of [admin, theirs.users.scorer, outsider]) {
        expect(await release(viewer, 'phone-1')).toBe(false);
      }
      await expect(release(null, 'phone-1')).rejects.toMatchObject(denied);
      expect(await release(scorer, 'phone-1')).toBe(true);
    }),
  );

  it('makes an event wait for a handover that is under way, then refuses it', async () => {
    // Two connections only see each other's work once it is stored, so this test cleans up itself.
    const club = await db.begin((sql) => addClub(sql, 'Handover Club'));
    const match = club.matches.public;
    try {
      let late: Promise<unknown> = Promise.resolve();
      await db.begin(async (sql) => {
        await become(sql, club.users.admin);
        await takeLock(sql, match, 1);
        late = db.begin(async (other) => {
          await become(other, club.users.scorer);
          await store(other, event(match, 2));
        });
        late.catch(() => undefined);
        await expect
          .poll(
            async () =>
              (await db`select from pg_stat_activity where wait_event_type = 'Lock'`).count,
          )
          .toBeGreaterThan(0);
      });
      await expect(late).rejects.toMatchObject(conflict('lock'));
    } finally {
      const matches = Object.values(club.matches);
      for (const table of ['match_events', 'scoring_locks', 'reports', 'match_players']) {
        await db`delete from ${db(table)} where match_id in ${db(matches)}`;
      }
      await db`delete from matches where club_id = ${club.id}`;
      await db`delete from clubs where id = ${club.id}`;
      await db`delete from auth.users where id in ${db(Object.values(club.users))}`;
    }
  });
});
