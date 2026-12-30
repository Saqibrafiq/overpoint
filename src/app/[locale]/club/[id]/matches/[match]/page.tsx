import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ComponentProps } from 'react';
import { MatchPanel } from '@/features/match-setup';
import { PanelPage } from '@/shared/ui/site/panel-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('matchSetup');
  return { title: `${t('title')} · Overpoint`, robots: { index: false } };
}

export default function MatchPage(props: ComponentProps<typeof MatchPanel>) {
  return (
    <PanelPage width="full">
      <MatchPanel {...props} />
    </PanelPage>
  );
}
