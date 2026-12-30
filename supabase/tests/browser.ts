import { randomUUID } from 'node:crypto';
import { expect, vi } from 'vitest';
import { readEmail, readLocalSupabase } from '../../test/local-supabase';
import { db } from './database';

/** The cookies of the browser that calls the server actions. */
export const cookies = new Map<string, string>();

/** Stands in for next/headers, which only works inside a request. */
export const nextHeaders = {
  headers: () => Promise.resolve(new Headers({ origin: 'http://localhost:3000' })),
  cookies: () =>
    Promise.resolve({
      getAll: () => [...cookies].map(([name, value]) => ({ name, value })),
      set: (name: string, value: string) =>
        value ? cookies.set(name, value) : cookies.delete(name),
    }),
};

export function useLocalSupabase() {
  for (const [name, value] of Object.entries(readLocalSupabase())) vi.stubEnv(name, value);
}

export interface Person {
  id: string;
  email: string;
  session: [string, string][];
}

/** Creates an account with a real sign-in email. */
export async function signUp(): Promise<Person> {
  const { requestLink, confirmLink } = await import('@/features/auth/server/actions');
  const email = `${randomUUID()}@example.com`;
  cookies.clear();
  await requestLink({ locale: 'en', next: '/en' }, email);
  const { link } = await readEmail(email);
  expect(await confirmLink(link.searchParams.get('token'))).toMatchObject({ ok: true });
  const [user] = await db<{ id: string }[]>`select id from auth.users where email = ${email}`;
  return { id: user?.id ?? '', email, session: [...cookies] };
}

/** Switches to the session of someone else, or to a visitor. */
export function continueAs(person: Person | null) {
  cookies.clear();
  for (const [name, value] of person?.session ?? []) cookies.set(name, value);
}

/** What actions return. */
export const done = { ok: true };
export const failed = (kind: string, messageKey: string) => ({
  ok: false,
  error: { kind, messageKey },
});
