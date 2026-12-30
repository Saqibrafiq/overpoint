'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { useRouter } from '@/shared/i18n/navigation';
import { SectionError } from '@/shared/ui/feedback/section-error';

/** Replaces the match list if the server couldn't read it. */
export function ListError({ reference }: { reference: string | undefined }) {
  const t = useTranslations('matches.failed');
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <div aria-busy={isPending} className="rounded-lg border bg-surface">
      <SectionError
        title={t('title')}
        description={t('description')}
        reference={reference}
        onRetry={() => {
          startTransition(() => {
            router.refresh();
          });
        }}
      />
    </div>
  );
}
