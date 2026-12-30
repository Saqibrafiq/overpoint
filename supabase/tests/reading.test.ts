import { describe, expect, it } from 'vitest';
import { as, db, denied, withClubs } from './database';
import type { Club, Fixture } from './fixture';

const viewers = {
  admin: ({ ours }: Fixture) => ours.users.admin,
  scorer: ({ ours }: Fixture) => ours.users.scorer,
  member: ({ ours }: Fixture) => ours.users.member,
  outsider: ({ outsider }: Fixture) => outsider,
  visitor: () => null,
};
type ViewerName = keyof typeof viewers;

const club = (of: Club) => of.id;
const publicMatch = (of: Club) => of.matches.public;
const membersMatch = (of: Club) => of.matches.members;

/** What each viewer sees: rows of their own club, and of a club they have nothing to do with. */
const tables: {
  table: string;
  column: string;
  row: (of: Club) => string;
  own: ViewerName[];
  others: ViewerName[];
}[] = [
  { table: 'clubs', column: 'id', row: club, own: ['admin', 'scorer', 'member'], others: [] },
  {
    table: 'memberships',
    column: 'club_id',
    row: club,
    own: ['admin', 'scorer', 'member'],
    others: [],
  },
  { table: 'invitations', column: 'club_id', row: club, own: ['admin'], others: [] },
  { table: 'teams', column: 'club_id', row: club, own: ['admin', 'scorer', 'member'], others: [] },
  {
    table: 'players',
    column: 'club_id',
    row: club,
    own: ['admin', 'scorer', 'member'],
    others: [],
  },
  ...['match_players', 'scoring_locks'].flatMap((table) =>
    [publicMatch, membersMatch].map((row) => ({
      table,
      column: 'match_id',
      row,
      own: ['admin', 'scorer', 'member'] satisfies ViewerName[],
      others: [],
    })),
  ),
  ...[
    { table: 'matches', column: 'id' },
    { table: 'match_events', column: 'match_id' },
    { table: 'reports', column: 'match_id' },
  ].flatMap((entry) => [
    {
      ...entry,
      row: publicMatch,
      own: Object.keys(viewers) as ViewerName[],
      others: Object.keys(viewers) as ViewerName[],
    },
    {
      ...entry,
      row: membersMatch,
      own: ['admin', 'scorer', 'member'] satisfies ViewerName[],
      others: [],
    },
  ]),
];

const cases = tables.flatMap((entry) =>
  (Object.keys(viewers) as ViewerName[]).map((viewer) => ({
    ...entry,
    viewer,
    what:
      entry.row === publicMatch
        ? 'public match'
        : entry.row === membersMatch
          ? 'members match'
          : 'club',
  })),
);

describe('reading', () => {
  it.each(cases)('$viewer reads $table of a $what', ({ table, column, row, own, others, viewer }) =>
    withClubs(async (sql, fixture) => {
      const count = async (of: Club) => {
        try {
          const [found] = await as(
            sql,
            viewers[viewer](fixture),
            (api) => api<{ rows: number }[]>`
              select count(${api(column)})::int as rows from ${api(table)}
              where ${api(column)} = ${row(of)}`,
          );
          return found?.rows ?? 0;
        } catch (error) {
          // Tables that a viewer has no use for are closed altogether.
          expect(error).toMatchObject(denied);
          return 0;
        }
      };
      expect({
        own: (await count(fixture.ours)) > 0,
        others: (await count(fixture.theirs)) > 0,
      }).toEqual({
        own: own.includes(viewer),
        others: others.includes(viewer),
      });
    })(),
  );

  it('covers every table, and each has row-level security', async () => {
    const found = await db<{ relname: string; relrowsecurity: boolean }[]>`
      select relname, relrowsecurity from pg_class
      where relnamespace = 'public'::regnamespace and relkind in ('r', 'v', 'm', 'p', 'f')`;
    expect(found.every(({ relrowsecurity }) => relrowsecurity)).toBe(true);
    expect(new Set(found.map(({ relname }) => relname))).toEqual(
      new Set(tables.map(({ table }) => table)),
    );
  });

  it(
    'shows members only their own membership',
    withClubs(async (sql, { ours }) => {
      const rows = await as(sql, ours.users.member, (api) => api`select user_id from memberships`);
      expect(rows).toEqual([{ user_id: ours.users.member }]);
    }),
  );

  it.each([
    ['invitations', 'token_hash'],
    ['match_events', 'created_by'],
    ['match_events', 'device_id'],
  ])('never shows %s.%s, not even to admins', (table, column) =>
    withClubs(async (sql, { ours }) => {
      const read = as(
        sql,
        ours.users.admin,
        (api) => api`select ${api(column)} from ${api(table)}`,
      );
      await expect(read).rejects.toMatchObject(denied);
    })(),
  );
});

describe('names in a line-up', () => {
  const lineup = (fixture: Fixture, viewer: string | null, match: string) => ({
    sql: (api: Parameters<Parameters<typeof as>[2]>[0]) =>
      api`select side, position, name, initials, shirt_number from match_lineup(${match})`,
    viewer,
    fixture,
  });

  it.each(['visitor', 'outsider'] as const)('hides names without consent from a %s', (viewer) =>
    withClubs(async (sql, fixture) => {
      const query = lineup(fixture, viewers[viewer](fixture), fixture.ours.matches.public);
      expect(await as(sql, query.viewer, query.sql)).toEqual([
        { side: 'home', position: 1, name: null, initials: 'PP', shirt_number: 7 },
        { side: 'home', position: 2, name: 'Paul Public', initials: 'PP', shirt_number: null },
        { side: 'away', position: 1, name: null, initials: 'OO', shirt_number: null },
        { side: 'away', position: 2, name: null, initials: null, shirt_number: null },
      ]);
    })(),
  );

  it(
    'shows members all names',
    withClubs(async (sql, fixture) => {
      const query = lineup(fixture, fixture.ours.users.member, fixture.ours.matches.members);
      const rows = await as(sql, query.viewer, query.sql);
      expect(rows.map((row) => row.name as unknown)).toEqual([
        'Priya Private',
        'Paul Public',
        'Oscar Opponent',
        null,
      ]);
    }),
  );

  it.each(['match_lineup', 'match_club'])('%s keeps members-only matches private', (name) =>
    withClubs(async (sql, { ours, theirs, outsider }) => {
      for (const viewer of [null, outsider, theirs.users.admin]) {
        const rows = await as(
          sql,
          viewer,
          (api) => api`select * from ${api(name)}(${ours.matches.members})`,
        );
        expect(rows).toEqual([]);
      }
    })(),
  );

  it(
    'names the club and team of a public match',
    withClubs(async (sql, { ours }) => {
      const rows = await as(
        sql,
        null,
        (api) => api`select * from match_club(${ours.matches.public})`,
      );
      expect(rows).toEqual([
        { club_name: 'Our Club', club_short_name: 'Our', team_name: '1st XI' },
      ]);
    }),
  );
});
