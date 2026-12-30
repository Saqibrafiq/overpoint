'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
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
    try {
      await navigator.clipboard.writeText(reference);
      notify.success(t('copied'));
    } catch {
      // Clipboard access can be blocked. The code stays visible and selectable.
    }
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
