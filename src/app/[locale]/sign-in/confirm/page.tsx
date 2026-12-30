import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { type AuthSearchParams, ConfirmPanel } from '@/features/auth';
import { PanelPage } from '@/shared/ui/site/panel-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.confirm');
  // The address holds a sign-in token, so it must not reach other sites or search engines.
  return { title: `${t('title')} · Overpoint`, robots: { index: false }, referrer: 'no-referrer' };
}

export default function ConfirmPage({ searchParams }: AuthSearchParams) {
  return (
    <PanelPage>
      <ConfirmPanel searchParams={searchParams} />
    </PanelPage>
  );
}
