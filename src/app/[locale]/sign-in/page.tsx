import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AuthPage, type AuthSearchParams, SignInPanel } from '@/features/auth';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.signIn');
  return { title: `${t('title')} · Overpoint` };
}

export default function SignInPage({ searchParams }: AuthSearchParams) {
  return (
    <AuthPage>
      <SignInPanel searchParams={searchParams} />
    </AuthPage>
  );
}
