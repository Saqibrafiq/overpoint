import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ClubPanel } from '@/features/club-admin';
import { PanelPage } from '@/shared/ui/site/panel-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('club');
  return { title: `${t('title')} · Overpoint`, robots: { index: false } };
}

export default function ClubPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <PanelPage width="wide">
      <ClubPanel params={params} />
    </PanelPage>
  );
}
