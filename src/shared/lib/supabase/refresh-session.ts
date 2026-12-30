import type { NextRequest, NextResponse } from 'next/server';
import { reportError } from '../report';
import { createSessionClient } from './session';

type SetCookies = (response: NextResponse) => void;

const isSessionCookie = ({ name }: { name: string }) => /^sb-.+-auth-token(\.\d+)?$/.test(name);

/**
 * Renews a session that is about to end, for this request and for the browser. Pages can't write
 * cookies, so this happens before they render. Visitors without a session cost nothing, and a
 * session that can't be renewed never stops a page from loading.
 */
export async function refreshSession(request: NextRequest): Promise<SetCookies> {
  const changes: SetCookies[] = [];
  if (request.cookies.getAll().some(isSessionCookie)) {
    try {
      const supabase = createSessionClient({
        getAll: () => request.cookies.getAll(),
        setAll: (changed, headers) => {
          for (const { name, value } of changed) request.cookies.set(name, value);
          changes.push((response) => {
            for (const { name, value, options } of changed)
              response.cookies.set(name, value, options);
            for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
          });
        },
      });
      await supabase.auth.getClaims();
    } catch (error) {
      reportError(error, { feature: 'auth' });
    }
  }
  return (response) => {
    for (const apply of changes) apply(response);
  };
}
