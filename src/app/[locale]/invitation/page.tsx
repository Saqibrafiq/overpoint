import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ComponentProps } from 'react';
import { InvitationPanel } from '@/features/club-admin';
import { PanelPage } from '@/shared/ui/site/panel-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('club.invitation');
  // The address holds a secret, so it must not reach other sites or search engines.
  return { title: `${t('page')} · Overpoint`, robots: { index: false }, referrer: 'no-referrer' };
}

export default function InvitationPage({ searchParams }: ComponentProps<typeof InvitationPanel>) {
  return (
    <PanelPage>
      <InvitationPanel searchParams={searchParams} />
    </PanelPage>
  );
}
