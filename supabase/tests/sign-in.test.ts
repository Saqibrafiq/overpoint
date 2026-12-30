import { execSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from './database';

const cookies = new Map<string, string>();
vi.mock('next/headers', () => ({
  headers: () => Promise.resolve(new Headers({ origin: 'http://localhost:3000' })),
  cookies: () =>
    Promise.resolve({
      getAll: () => [...cookies].map(([name, value]) => ({ name, value })),
      set: (name: string, value: string) =>
        value ? cookies.set(name, value) : cookies.delete(name),
    }),
}));
const locale = vi.hoisted(() => ({ current: 'en' }));
vi.mock('next-intl/server', () => ({ getLocale: () => Promise.resolve(locale.current) }));

const mail = 'http://127.0.0.1:54324/api/v1';

/** The newest email to this address, as the user gets it. */
async function readEmail(address: string) {
  const search = await fetch(`${mail}/search?query=${encodeURIComponent(`to:${address}`)}`);
  const { messages } = (await search.json()) as { messages: { ID: string }[] };
  const message = await fetch(`${mail}/message/${messages[0]?.ID ?? ''}`);
  const { HTML } = (await message.json()) as { HTML: string };
  const link = /href="([^"]+)"/.exec(HTML)?.[1]?.replaceAll('&amp;', '&') ?? '';
  return { html: HTML, link: new URL(link) };
}

async function loadAuth() {
  const actions = await import('@/features/auth/server/actions');
  const account = await import('@/features/auth/server/account');
  return { ...actions, ...account };
}

async function signIn(address: string) {
  const { requestLink, confirmLink } = await loadAuth();
  expect(await requestLink(address, '/en/clubs?tab=1')).toEqual({ ok: true, data: undefined });
  const { link } = await readEmail(address);
  const token = link.searchParams.get('token');
  return { link, token, result: await confirmLink(token) };
}

beforeAll(() => {
  const status = execSync('pnpm exec supabase status -o json', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  const { API_URL, ANON_KEY } = JSON.parse(status.slice(status.indexOf('{'))) as Record<
    string,
    string
  >;
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', API_URL);
  vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', ANON_KEY);
}, 30_000);

let address: string;
beforeEach(() => {
  cookies.clear();
  locale.current = 'en';
  address = `${randomUUID()}@example.com`;
  return async () => {
    await db`delete from auth.users where email = ${address}`;
  };
});

describe('sign-in', () => {
  it('sends a link that signs in once and leads back', async () => {
    const { confirmLink } = await loadAuth();
    const { link, token, result } = await signIn(` ${address.toUpperCase()} `);

    expect(link.origin + link.pathname).toBe('http://localhost:3000/en/sign-in/confirm');
    expect(link.searchParams.get('next')).toBe('/en/clubs?tab=1');
    expect(result.ok).toBe(true);
    expect(cookies.size).toBeGreaterThan(0);

    expect(await confirmLink(token)).toEqual({
      ok: false,
      error: { kind: 'validation', messageKey: 'linkExpired' },
    });
  });

  it('writes in German to people who use the app in German', async () => {
    locale.current = 'de';
    const { requestLink } = await loadAuth();
    await requestLink(address, '/de');
    const { html, link } = await readEmail(address);
    expect(html).toContain('Bei Overpoint anmelden');
    expect(link.pathname).toBe('/de/sign-in/confirm');
  });

  it.each(['', 'nobody', undefined])('refuses %s as an address', async (value) => {
    const { requestLink } = await loadAuth();
    expect(await requestLink(value, '/')).toMatchObject({
      ok: false,
      error: { kind: 'validation' },
    });
  });

  it('ends the session on sign-out', async () => {
    const { signOut, readMyData } = await loadAuth();
    await signIn(address);
    await signOut();
    expect(cookies.size).toBe(0);
    await expect(readMyData()).rejects.toMatchObject({ kind: 'unauthorized' });
  });
});

describe('the proxy', () => {
  const visit = async (change: (session: Record<string, unknown>) => void) => {
    await signIn(address);
    const [name = '', value = ''] = [...cookies].find(([key]) => key.endsWith('-auth-token')) ?? [];
    const session = JSON.parse(
      Buffer.from(value.replace('base64-', ''), 'base64url').toString(),
    ) as Record<string, unknown>;
    change(session);
    const changed = `base64-${Buffer.from(JSON.stringify(session)).toString('base64url')}`;
    const { default: proxy } = await import('@/proxy');
    const { NextRequest } = await import('next/server');
    const headers = { cookie: `${name}=${changed}` };
    const response = await proxy(new NextRequest('http://localhost:3000/en', { headers }));
    return { status: response.status, cookie: response.cookies.get(name) };
  };

  it('renews a session that is about to end, for another 30 days', async () => {
    const { status, cookie } = await visit((session) => (session.expires_at = 1));
    expect(status).toBe(200);
    expect(cookie).toMatchObject({ maxAge: 30 * 24 * 60 * 60 });
    expect(cookie?.value).toMatch(/^base64-/);
  });

  it('leaves a fresh session alone', async () => {
    expect((await visit(() => undefined)).cookie).toBeUndefined();
  });
});

describe('the account', () => {
  it('can be exported and deleted', async () => {
    const { readMyData, deleteAccount } = await loadAuth();
    await signIn(address);

    expect(await readMyData()).toMatchObject({
      account: { email: address },
      memberships: [],
      players: [],
      invitations: [],
      scoredMatches: [],
    });
    expect((await deleteAccount()).ok).toBe(true);
    expect((await db`select from auth.users where email = ${address}`).count).toBe(0);
    expect(cookies.size).toBe(0);
  });

  it('of the last admin stays until someone else is admin', async () => {
    const { deleteAccount } = await loadAuth();
    await signIn(address);
    const [club] = await db<{ id: string }[]>`
      insert into clubs (name, short_name) values ('Last Admin Club', 'LAC') returning id`;
    const id = club?.id ?? '';
    try {
      await db`insert into memberships (club_id, user_id, role)
        select ${id}, id, 'admin' from auth.users where email = ${address}`;
      expect(await deleteAccount()).toEqual({
        ok: false,
        error: { kind: 'conflict', messageKey: 'lastAdmin' },
      });
    } finally {
      await db`delete from clubs where id = ${id}`;
    }
  });
});
