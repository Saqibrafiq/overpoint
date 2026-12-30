import { getLocale } from 'next-intl/server';
import { connection } from 'next/server';
import { redirect } from '@/shared/i18n/navigation';
import { toReturnPath } from '../domain/return-path';
import { confirmLink, deleteAccount, requestLink, signOut } from '../server/actions';
import { readEmail } from '../server/session';
import { AccountDetails } from './account-details';
import { ConfirmSignIn } from './confirm-sign-in';
import { SignInForm } from './sign-in-form';

export interface AuthSearchParams {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** The parts that depend on the request. The page around them can be prepared ahead of time. */
export async function SignInPanel({ searchParams }: AuthSearchParams) {
  const [{ next }, locale] = await Promise.all([searchParams, getLocale()]);
  return <SignInForm requestLink={requestLink.bind(null, { locale, next: toReturnPath(next) })} />;
}

export async function ConfirmPanel({ searchParams }: AuthSearchParams) {
  const { next, token } = await searchParams;
  return (
    <ConfirmSignIn confirmLink={confirmLink.bind(null, token)} returnPath={toReturnPath(next)} />
  );
}

export async function AccountPanel() {
  // Whether a session is still valid depends on the time, so this is never prepared in advance.
  await connection();
  const [email, locale] = await Promise.all([readEmail(), getLocale()]);
  if (!email) {
    return redirect({
      href: { pathname: '/sign-in', query: { next: `/${locale}/account` } },
      locale,
    });
  }
  return <AccountDetails email={email} signOut={signOut} deleteAccount={deleteAccount} />;
}
