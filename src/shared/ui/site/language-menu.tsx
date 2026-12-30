'use client';

import { ChevronDown } from 'lucide-react';
import { hasLocale, useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/shared/i18n/navigation';
import { routing } from '@/shared/i18n/routing';
import { Button } from '../button';
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from '../menu';

/** The languages as menu items. Changing one keeps the page and its filters. */
export function LanguageItems() {
  const t = useTranslations('common.languages');
  const current = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <MenuRadioGroup
      aria-label={t('label')}
      value={current}
      onValueChange={(locale) => {
        if (!hasLocale(routing.locales, locale)) return;
        router.replace(`${pathname}${window.location.search}`, { locale });
      }}
    >
      {routing.locales.map((locale) => (
        <MenuRadioItem key={locale} value={locale} lang={locale}>
          {t(locale)}
        </MenuRadioItem>
      ))}
    </MenuRadioGroup>
  );
}

export function LanguageMenu() {
  const t = useTranslations('common.languages');
  const locale = useLocale();

  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="secondary" size="sm" className="rounded-full">
          <span className="sr-only">{t('label')}: </span>
          <span className="uppercase">{locale}</span>
          <ChevronDown aria-hidden />
        </Button>
      </MenuTrigger>
      <MenuContent>
        <LanguageItems />
      </MenuContent>
    </Menu>
  );
}
