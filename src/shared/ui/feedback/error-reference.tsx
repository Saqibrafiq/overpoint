'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { copyText } from '@/shared/lib/copy-text';
import { Button } from '../button';
import { notify } from './notify';

/** The code a visitor can quote, with the local time and a copy button. */
export function ErrorReference({ reference }: { reference: string }) {
  const t = useTranslations('errors.reference');
  const format = useFormatter();
  const [time] = useState(() =>
    format.dateTime(new Date(), {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }),
  );

  async function copy() {
    if (await copyText(reference)) notify.success(t('copied'));
  }

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 rounded-sm border bg-surface px-4 py-2 text-xs text-fg-muted">
      <span>{t('label')}</span>
      <span className="font-mono text-mono-sm">
        {reference} · {time}
      </span>
      <Button variant="ghost" size="sm" onClick={() => void copy()}>
        {t('copy')}
      </Button>
    </div>
  );
}
