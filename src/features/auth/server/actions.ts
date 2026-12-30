'use server';

import { getLocale } from 'next-intl/server';
import { headers } from 'next/headers';
import { toActionResult } from '@/shared/lib/action-result';
import { AppError } from '@/shared/lib/errors';
import { toReturnPath } from '../domain/return-path';
import { emailSchema, linkTokenSchema } from '../schemas';
import { deleteMyAccount } from './account';
import { endSession, redeemLink, sendLink } from './session';

/** Emails a sign-in link that leads back to the page the user came from. */
export async function requestLink(email: unknown, returnTo: unknown) {
  return toActionResult('auth', async () => {
    const parsed = emailSchema.safeParse(email);
    const origin = (await headers()).get('origin');
    if (!parsed.success || !origin) throw new AppError('validation', 'validation');

    const locale = await getLocale();
    const page = new URL(`/${locale}/sign-in/confirm`, origin);
    page.searchParams.set('next', toReturnPath(returnTo));
    await sendLink({ email: parsed.data, locale, page: page.href });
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
