import { execFileSync } from 'node:child_process';

const cli = 'node_modules/supabase/dist/supabase.js';

/** The settings of the local Supabase, for tests that need sign-in. */
export function readLocalSupabase() {
  try {
    const status = execFileSync(process.execPath, [cli, 'status', '-o', 'json'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const { API_URL, ANON_KEY } = JSON.parse(status.slice(status.indexOf('{'))) as {
      API_URL: string;
      ANON_KEY: string;
    };
    return { NEXT_PUBLIC_SUPABASE_URL: API_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY: ANON_KEY };
  } catch (cause) {
    throw new Error('These tests need the local Supabase: pnpm db:start && pnpm db:migrate', {
      cause,
    });
  }
}

/** The link in the newest email to this address. */
export async function readEmail(address: string) {
  const mail = 'http://127.0.0.1:54324/api/v1';
  const search = await fetch(`${mail}/search?query=${encodeURIComponent(`to:${address}`)}`);
  const { messages } = (await search.json()) as { messages: { ID: string }[] };
  const message = await fetch(`${mail}/message/${messages[0]?.ID ?? ''}`);
  const { HTML: html } = (await message.json()) as { HTML: string };
  const link = /href="([^"]+)"/.exec(html)?.[1]?.replaceAll('&amp;', '&') ?? '';
  return { html, link: new URL(link) };
}
