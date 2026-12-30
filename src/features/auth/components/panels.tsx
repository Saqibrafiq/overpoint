import { getLocale } from 'next-intl/server';
import { toReturnPath } from '../domain/return-path';
import { confirmLink, deleteAccount, requestLink, signOut } from '../server/actions';
import { requireSignIn } from '../server/require-sign-in';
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
  const email = await requireSignIn('/account');
  return <AccountDetails email={email} signOut={signOut} deleteAccount={deleteAccount} />;
}
