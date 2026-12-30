import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getTranslations } from 'next-intl/server';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import type { ReactNode } from 'react';
import { routing } from '@/shared/i18n/routing';
import { OfflineNotice } from '@/shared/ui/feedback/offline-notice';
import { MotionProvider } from '@/shared/ui/motion/motion-provider';
import { SiteFooter } from '@/shared/ui/site/site-footer';
import { SiteHeader } from '@/shared/ui/site/site-header';
import { ThemeProvider } from '@/shared/ui/theme-provider';
import { Toaster } from '@/shared/ui/toaster';
import { fontVariables } from '../fonts';
import '../globals.css';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('common.metadata');
  return { title: t('title'), description: t('description') };
}

export default async function LocaleLayout({ children }: Readonly<{ children: ReactNode }>) {
  const locale = await getLocale();

  return (
    // next-themes sets the theme class before hydration, so it can differ from the server's.
    <html lang={locale} className={`${fontVariables} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          <NextIntlClientProvider>
            <NuqsAdapter>
              <MotionProvider>
                <SiteHeader />
                {children}
                <SiteFooter />
              </MotionProvider>
            </NuqsAdapter>
            <Toaster />
            <OfflineNotice />
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
