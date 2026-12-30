import { getLocale } from 'next-intl/server';
import { connection } from 'next/server';
import { redirect } from '@/shared/i18n/navigation';
import { readEmail } from './session';

/** The email address of the user. Visitors sign in first, and then come back to this path. */
export async function requireSignIn(path: string) {
  // Whether a session is still valid depends on the time, so this is never prepared in advance.
  await connection();
  const [email, locale] = await Promise.all([readEmail(), getLocale()]);
  if (email) return email;
  return redirect({
    href: { pathname: '/sign-in', query: { next: `/${locale}${path}` } },
    locale,
  });
}
