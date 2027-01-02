import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ComponentProps } from 'react';
import { ScoringPanel } from '@/features/scoring';
import { PanelPage } from '@/shared/ui/site/panel-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('scoring');
  return { title: `${t('title')} · Overpoint`, robots: { index: false } };
}

export default function ScorePage(props: ComponentProps<typeof ScoringPanel>) {
  return (
    <PanelPage width="app">
      <ScoringPanel {...props} />
    </PanelPage>
  );
}
