import { render } from '@testing-library/react';
import { type Locale, NextIntlClientProvider } from 'next-intl';
import type { ReactNode } from 'react';
import { messages } from '@/shared/i18n/messages';

/** Renders with real translations, as the app does. */
export function renderWithIntl(ui: ReactNode, locale: Locale = 'en') {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="UTC">
      {ui}
    </NextIntlClientProvider>,
  );
}
