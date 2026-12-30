'use client';

import { CircleUserRound, List, Menu as MenuIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { links } from '@/shared/config/links';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '../button';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '../menu';
import { GitHubIcon } from './github-icon';
import { LanguageItems } from './language-menu';

/** Everything the desktop header shows in a row. */
export function MobileMenu() {
  const t = useTranslations('common.site');

  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="ghost" size="icon-lg" aria-label={t('menu')}>
          <MenuIcon aria-hidden />
        </Button>
      </MenuTrigger>
      <MenuContent>
        <MenuItem asChild>
          <Link href="/#matches">
            <List aria-hidden />
            {t('matches')}
          </Link>
        </MenuItem>
        <MenuItem asChild>
          <Link href="/account">
            <CircleUserRound aria-hidden />
            {t('account')}
          </Link>
        </MenuItem>
        <MenuItem asChild>
          <a href={links.github}>
            <GitHubIcon />
            {t('github')}
          </a>
        </MenuItem>
        <MenuSeparator />
        <LanguageItems />
      </MenuContent>
    </Menu>
  );
}
