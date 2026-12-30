import type { Locale } from 'next-intl';

/** Day before month in both languages, as in 12 Oct 2026. */
const dateLocales: Record<Locale, string> = { en: 'en-GB', de: 'de-DE' };

/** Formats a moment in the time zone of the device, such as 22 May 2027, 13:00. */
export function formatDateTime(moment: string, locale: Locale) {
  return new Intl.DateTimeFormat(dateLocales[locale], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(moment));
}

/** Formats a date without a time, such as 2026-10-12. */
export function formatDate(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(dateLocales[locale], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date));
}
