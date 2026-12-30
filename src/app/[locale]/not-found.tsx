import { House } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { ErrorScene } from '@/shared/ui/feedback/error-scene';

export default function NotFoundPage() {
  const t = useTranslations();

  return (
    <ErrorScene
      scene="not-found"
      badge={t('errors.pages.notFound.badge')}
      title={t('errors.pages.notFound.title')}
      description={t('errors.pages.notFound.description')}
      actions={
        <Button size="lg" asChild>
          <Link href="/">
            <House aria-hidden />
            {t('common.actions.goHome')}
          </Link>
        </Button>
      }
    />
  );
}
