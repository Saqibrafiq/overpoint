import createMiddleware from 'next-intl/middleware';
import type { NextRequest } from 'next/server';
import { routing } from '@/shared/i18n/routing';
import { refreshSession } from '@/shared/lib/supabase/refresh-session';

const handleLocale = createMiddleware(routing);

export default async function proxy(request: NextRequest) {
  const setCookies = await refreshSession(request);
  const response = handleLocale(request);
  setCookies(response);
  return response;
}

export const config = {
  // Every path except API routes, Next.js and Vercel internals, and files with an extension.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
