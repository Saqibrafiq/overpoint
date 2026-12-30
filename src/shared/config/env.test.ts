// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest';

const names = [
  'AI_PROVIDER',
  'ANTHROPIC_API_KEY',
  'RATE_LIMIT_REPORTS_PER_DAY',
  'SENTRY_DSN',
  'NEXT_PUBLIC_SENTRY_DSN',
  'NEXT_PUBLIC_SUPABASE_URL',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
];

async function loadEnv(values: Record<string, string> = {}) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  return (await import('./env')).env;
}

/** Loads the env with bad values and returns what the developer sees in the console. */
async function loadInvalidEnv(values: Record<string, string>) {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  await expect(loadEnv(values)).rejects.toThrow('Invalid environment variables');
  return JSON.stringify(log.mock.calls);
}

describe('env', () => {
  beforeEach(() => {
    vi.resetModules();
    for (const name of names) vi.stubEnv(name, '');
  });

  it('works without any configuration', async () => {
    const env = await loadEnv();

    expect(env.AI_PROVIDER).toBeUndefined();
    expect(env.RATE_LIMIT_REPORTS_PER_DAY).toBe(10);
  });

  it('converts numbers', async () => {
    const env = await loadEnv({ RATE_LIMIT_REPORTS_PER_DAY: '25' });

    expect(env.RATE_LIMIT_REPORTS_PER_DAY).toBe(25);
  });

  it('accepts a DSN from the EU region', async () => {
    const dsn = 'https://key@o1.ingest.de.sentry.io/1';

    expect((await loadEnv({ SENTRY_DSN: dsn })).SENTRY_DSN).toBe(dsn);
  });

  it('accepts a provider that has its key', async () => {
    const env = await loadEnv({ AI_PROVIDER: 'anthropic', ANTHROPIC_API_KEY: 'test-key' });

    expect(env.AI_PROVIDER).toBe('anthropic');
  });

  it.each([
    ['SENTRY_DSN', 'not-a-url'],
    ['SENTRY_DSN', 'https://key@o1.ingest.us.sentry.io/1'],
    ['NEXT_PUBLIC_SENTRY_DSN', 'not-a-url'],
    ['RATE_LIMIT_REPORTS_PER_DAY', '0'],
    ['AI_PROVIDER', 'unknown'],
    ['NEXT_PUBLIC_SUPABASE_URL', 'not-a-url'],
    ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'sb_secret_test'],
    ['NEXT_PUBLIC_SUPABASE_ANON_KEY', `x.${btoa('{"role":"service_role"}')}.x`],
  ])('rejects an invalid %s and names it', async (name, value) => {
    expect(await loadInvalidEnv({ [name]: value })).toContain(name);
  });

  it('requires the key of the chosen provider', async () => {
    expect(await loadInvalidEnv({ AI_PROVIDER: 'anthropic' })).toContain('ANTHROPIC_API_KEY');
  });
});
