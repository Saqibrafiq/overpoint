import { defineConfig } from 'drizzle-kit';

/** The database of `pnpm db:start`. Its password is the public default of every local Supabase. */
const localDatabase = 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './src/db/migrations',
  casing: 'snake_case',
  dbCredentials: { url: process.env.DATABASE_URL ?? localDatabase },
  strict: true,
});
