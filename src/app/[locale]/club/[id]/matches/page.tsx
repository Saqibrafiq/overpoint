import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ComponentProps } from 'react';
import { MatchesPanel } from '@/features/match-setup';
import { PanelPage } from '@/shared/ui/site/panel-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('matchSetup');
  return { title: `${t('list.title')} · Overpoint`, robots: { index: false } };
}

export default function MatchesPage(props: ComponentProps<typeof MatchesPanel>) {
  return (
    <PanelPage width="full">
      <MatchesPanel {...props} />
    </PanelPage>
  );
}
