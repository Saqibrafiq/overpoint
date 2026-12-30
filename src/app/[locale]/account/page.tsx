import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { AccountPanel, AuthPage } from '@/features/auth';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.account');
  return { title: `${t('title')} · Overpoint`, robots: { index: false } };
}

export default function AccountPage() {
  const t = useTranslations('auth.account');
  return (
    <AuthPage title={t('title')}>
      <AccountPanel />
    </AuthPage>
  );
}
