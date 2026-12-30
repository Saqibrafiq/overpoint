import type { Locale } from 'next-intl';

/** Day before month in both languages, as in 12 Oct 2026. */
const dateLocales: Record<Locale, string> = { en: 'en-GB', de: 'de-DE' };

/** Formats a date without a time, such as 2026-10-12. */
export function formatDate(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(dateLocales[locale], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date));
}
