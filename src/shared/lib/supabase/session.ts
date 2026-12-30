import { createServerClient, type SetAllCookies } from '@supabase/ssr';
import { env } from '@/shared/config/env';
import { AppError } from '../errors';

/** Signed in for 30 days after the last visit (FR-AC-01). */
const sessionLength = 30 * 24 * 60 * 60;

interface SessionCookies {
  getAll: () => { name: string; value: string }[];
  setAll: SetAllCookies;
}

/** A client that acts as the signed-in user, whose session is in the cookies. */
export function createSessionClient({ getAll, setAll }: SessionCookies) {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: key } = env;
  if (!url || !key) throw new AppError('unavailable', 'unavailable');
  return createServerClient(url, key, {
    cookies: {
      getAll,
      // The library always asks for 400 days, whatever its cookie options say. Zero deletes.
      setAll: (changed, headers) =>
        setAll(
          changed.map(({ options, ...cookie }) => ({
            ...cookie,
            options: {
              ...options,
              maxAge: Math.min(options.maxAge ?? sessionLength, sessionLength),
            },
          })),
          headers,
        ),
    },
  });
}
