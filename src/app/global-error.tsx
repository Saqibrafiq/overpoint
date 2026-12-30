'use client';

import { RotateCcw } from 'lucide-react';
import { hasLocale } from 'next-intl';
import { useSyncExternalStore } from 'react';
import { messages } from '@/shared/i18n/messages';
import { routing } from '@/shared/i18n/routing';
import { useErrorReport } from '@/shared/lib/use-error-report';
import { Button } from '@/shared/ui/button';
import { ErrorScene } from '@/shared/ui/feedback/error-scene';
import { fontVariables } from './fonts';
import './globals.css';

const neverChanges = () => () => undefined;

function readLocale() {
  const segment = window.location.pathname.split('/')[1];
  return hasLocale(routing.locales, segment) ? segment : routing.defaultLocale;
}

function readTheme() {
  const saved = localStorage.getItem('theme');
  if (saved === 'dark' || saved === 'light') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** Last resort when the layout itself fails, so it can't use the theme or translation providers. */
export default function GlobalError({ error }: { error: unknown }) {
  const locale = useSyncExternalStore(neverChanges, readLocale, () => routing.defaultLocale);
  const theme = useSyncExternalStore(neverChanges, readTheme, () => 'light');
  const reference = useErrorReport(error, 'layout');
  const { common, errors } = messages[locale];

  return (
    <html lang={locale} className={`${fontVariables} ${theme} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <title>{errors.pages.broken.title}</title>
        <ErrorScene
          scene="broken"
          badge={errors.pages.broken.badge}
          title={errors.pages.broken.title}
          description={errors.pages.broken.description}
          actions={
            <Button
              size="lg"
              onClick={() => {
                window.location.reload();
              }}
            >
              <RotateCcw aria-hidden />
              {common.actions.reload}
            </Button>
          }
          reference={reference && `${errors.reference.label} ${reference}`}
        />
      </body>
    </html>
  );
}
