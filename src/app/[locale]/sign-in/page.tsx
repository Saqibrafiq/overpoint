import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { type AuthSearchParams, SignInPanel } from '@/features/auth';
import { PanelPage } from '@/shared/ui/site/panel-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.signIn');
  return { title: `${t('title')} · Overpoint` };
}

export default function SignInPage({ searchParams }: AuthSearchParams) {
  return (
    <PanelPage>
      <SignInPanel searchParams={searchParams} />
    </PanelPage>
  );
}
