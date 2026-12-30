'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { formatDateTime } from '@/shared/lib/format-date';

const never = () => () => undefined;

/** Day and time where the viewer is. The server doesn't know that, so it leaves a space. */
export function MatchTime({ startsAt }: { startsAt: string }) {
  const locale = useLocale();
  const isBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return <time dateTime={startsAt}>{isBrowser ? formatDateTime(startsAt, locale) : '\u00A0'}</time>;
}

/** "T20", or "40 overs" for any other length. */
export function useFormatName() {
  const t = useTranslations('matchSetup.formats');
  return (overs: number) => (overs === 20 ? t('t20') : t('overs', { overs }));
}
