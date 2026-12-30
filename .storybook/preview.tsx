import { withThemeByClassName } from '@storybook/addon-themes';
import type { Preview } from '@storybook/nextjs-vite';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { fontVariables } from '../src/app/fonts';
import '../src/app/globals.css';
import { messages } from '../src/shared/i18n/messages';
import { routing } from '../src/shared/i18n/routing';
import { MotionProvider } from '../src/shared/ui/motion/motion-provider';

document.documentElement.classList.add(...fontVariables.split(' '), 'antialiased');

const preview: Preview = {
  parameters: {
    layout: 'centered',
    backgrounds: { disable: true },
    a11y: { test: 'error' },
    viewport: {
      options: {
        mobile: { name: 'Mobile 390', styles: { width: '390px', height: '844px' } },
        tablet: { name: 'Tablet 820', styles: { width: '820px', height: '1180px' } },
        desktop: { name: 'Desktop 1440', styles: { width: '1440px', height: '900px' } },
      },
    },
  },
  globalTypes: {
    locale: {
      toolbar: {
        title: 'Language',
        icon: 'globe',
        items: [
          { value: 'en', title: 'English' },
          { value: 'de', title: 'Deutsch' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { locale: 'en' },
  decorators: [
    (Story, { globals }) => {
      const requested: unknown = globals.locale;
      const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
      return (
        <NextIntlClientProvider locale={locale} messages={messages[locale]} timeZone="UTC">
          <MotionProvider>
            <Story />
          </MotionProvider>
        </NextIntlClientProvider>
      );
    },
    withThemeByClassName({ themes: { light: 'light', dark: 'dark' }, defaultTheme: 'dark' }),
  ],
};

export default preview;
