import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ComponentProps } from 'react';
import { NewMatchPanel } from '@/features/match-setup';
import { PanelPage } from '@/shared/ui/site/panel-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('matchSetup');
  return { title: `${t('title')} · Overpoint`, robots: { index: false } };
}

export default function NewMatchPage(props: ComponentProps<typeof NewMatchPanel>) {
  return (
    <PanelPage width="full">
      <NewMatchPanel {...props} />
    </PanelPage>
  );
}
