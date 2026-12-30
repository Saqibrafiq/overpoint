'use client';

import { House, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Link } from '@/shared/i18n/navigation';
import { useErrorReport } from '@/shared/lib/use-error-report';
import { useOnline } from '@/shared/lib/use-online';
import { Button } from '@/shared/ui/button';
import { ErrorReference } from '@/shared/ui/feedback/error-reference';
import { ErrorScene } from '@/shared/ui/feedback/error-scene';

interface ErrorPageProps {
  error: unknown;
  retry: () => void;
}

function OfflinePage({ retry }: Pick<ErrorPageProps, 'retry'>) {
  const t = useTranslations();

  return (
    <ErrorScene
      scene="offline"
      badge={t('errors.pages.offline.badge')}
      title={t('errors.pages.offline.title')}
      description={t('errors.pages.offline.description')}
      actions={
        <Button size="lg" onClick={retry}>
          <RotateCcw aria-hidden />
          {t('common.actions.tryAgain')}
        </Button>
      }
    />
  );
}

function BrokenPage({ error, retry }: ErrorPageProps) {
  const t = useTranslations();
  const reference = useErrorReport(error, 'route');

  return (
    <ErrorScene
      scene="broken"
      badge={t('errors.pages.broken.badge')}
      title={t('errors.pages.broken.title')}
      description={t('errors.pages.broken.description')}
      actions={
        <>
          <Button size="lg" onClick={retry}>
            <RotateCcw aria-hidden />
            {t('common.actions.tryAgain')}
          </Button>
          <Button size="lg" variant="secondary" asChild>
            <Link href="/">
              <House aria-hidden />
              {t('common.actions.goHome')}
            </Link>
          </Button>
        </>
      }
      reference={reference && <ErrorReference reference={reference} />}
    />
  );
}

export default function ErrorPage(props: ErrorPageProps) {
  const { retry } = props;
  const online = useOnline();
  const wasOffline = useRef(false);

  useEffect(() => {
    if (online && wasOffline.current) retry();
    wasOffline.current = !online;
  }, [online, retry]);

  return online ? <BrokenPage {...props} /> : <OfflinePage retry={retry} />;
}
