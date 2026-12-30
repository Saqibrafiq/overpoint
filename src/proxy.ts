import createMiddleware from 'next-intl/middleware';
import { routing } from '@/shared/i18n/routing';

export default createMiddleware(routing);

export const config = {
  // Every path except API routes, Next.js and Vercel internals, and files with an extension.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
