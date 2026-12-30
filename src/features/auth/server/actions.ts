'use server';

import { hasLocale, type Locale } from 'next-intl';
import { headers } from 'next/headers';
import { routing } from '@/shared/i18n/routing';
import { toActionResult } from '@/shared/lib/action-result';
import { AppError } from '@/shared/lib/errors';
import { toReturnPath } from '../domain/return-path';
import { linkTokenSchema, signInSchema } from '../schemas';
import { deleteMyAccount } from './account';
import { endSession, redeemLink, sendLink } from './session';

/** Emails a sign-in link that leads back to the page the user came from. */
export async function requestLink(page: { locale: Locale; next: string }, email: unknown) {
  return toActionResult('auth', async () => {
    const parsed = signInSchema.safeParse({ email });
    const origin = (await headers()).get('origin');
    if (!parsed.success || !origin) throw new AppError('validation', 'validation');

    // Actions can't read the language from the address, so the page sends it.
    const locale = hasLocale(routing.locales, page.locale) ? page.locale : routing.defaultLocale;
    const link = new URL(`/${locale}/sign-in/confirm`, origin);
    link.searchParams.set('next', toReturnPath(page.next));
    await sendLink({ ...parsed.data, locale, page: link.href });
  });
}

/** Finishes the sign-in. A button calls it, because email scanners open every link they see. */
export async function confirmLink(token: unknown) {
  return toActionResult('auth', async () => {
    const parsed = linkTokenSchema.safeParse(token);
    if (!parsed.success) throw new AppError('validation', 'linkExpired');
    await redeemLink(parsed.data);
  });
}

export async function signOut() {
  return toActionResult('auth', endSession);
}

export async function deleteAccount() {
  return toActionResult('auth', deleteMyAccount);
}
