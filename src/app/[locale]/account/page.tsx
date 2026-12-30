import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { AccountPanel } from '@/features/auth';
import { MyClubsPanel } from '@/features/club-admin';
import { PanelPage } from '@/shared/ui/site/panel-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.account');
  return { title: `${t('title')} · Overpoint`, robots: { index: false } };
}

export default function AccountPage() {
  const t = useTranslations('auth.account');
  return (
    <PanelPage title={t('title')} width="wide">
      <MyClubsPanel />
      <AccountPanel />
    </PanelPage>
  );
}
