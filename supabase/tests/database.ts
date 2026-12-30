import postgres, { type TransactionSql } from 'postgres';
import { afterAll, expect } from 'vitest';
import { seed, type Fixture } from './fixture';

/** Only ever the local database: the tests create users and clubs. */
export const db = postgres('postgresql://postgres:postgres@127.0.0.1:54322/postgres', {
  onnotice: () => undefined,
});

afterAll(() => db.end());

export type Sql = TransactionSql;

/** Someone who calls the database API: a user id, or null for a visitor without an account. */
type Viewer = string | null;

class Rollback extends Error {}

/** Runs a test with two clubs in the database, and undoes everything afterwards. */
export const withClubs = (run: (sql: Sql, fixture: Fixture) => Promise<void>) => async () => {
  const transaction = db.begin(async (sql) => {
    await run(sql, await seed(sql));
    throw new Rollback();
  });
  await expect(transaction).rejects.toBeInstanceOf(Rollback);
};

/** Switches to the role and the claims that the database API sets for this viewer. */
export async function become(sql: Sql, viewer: Viewer) {
  const role = viewer ? 'authenticated' : 'anon';
  const claims = JSON.stringify({ role, ...(viewer && { sub: viewer }) });
  await sql`select set_config('request.jwt.claims', ${claims}, true)`;
  await sql`select set_config('role', ${role}, true)`;
}

/** Runs one query as someone, then returns to the database owner. A failed query is undone. */
export async function as<Result>(
  sql: Sql,
  viewer: Viewer,
  query: (sql: Sql) => Promise<Result>,
): Promise<Result> {
  // The savepoint restores the role when the query fails.
  const result = await sql.savepoint(async (inner) => {
    await become(inner, viewer);
    const value = await query(inner);
    await inner`select set_config('role', 'postgres', true)`;
    return { value };
  });
  return (result as { value: Result }).value;
}

export const denied = { code: '42501' };
export const conflict = (hint: string) => ({ code: 'PT409', hint });
