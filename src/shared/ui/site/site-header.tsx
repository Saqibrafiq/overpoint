import { CircleUserRound } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { links } from '@/shared/config/links';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '../button';
import { ThemeToggle } from '../theme-toggle';
import { GitHubIcon } from './github-icon';
import { LanguageMenu } from './language-menu';
import { Logo } from './logo';
import { MobileMenu } from './mobile-menu';

export function SiteHeader() {
  const t = useTranslations('common.site');

  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-8 px-4 md:h-18 md:px-6">
        <Link href="/" aria-label={t('home')} className="rounded-xs focus-ring">
          <Logo />
        </Link>
        <nav aria-label={t('navigation')} className="hidden flex-1 md:block">
          <Link
            href="/#matches"
            className="rounded-xs text-sm font-medium text-fg-muted focus-ring transition-colors hover:text-fg"
          >
            {t('matches')}
          </Link>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {/* The menus know the current page, which is only known at request time on some pages. */}
          <div className="hidden md:block">
            <Suspense>
              <LanguageMenu />
            </Suspense>
          </div>
          <ThemeToggle />
          <Button variant="secondary" size="icon" asChild className="hidden md:inline-flex">
            <a href={links.github} aria-label={t('github')}>
              <GitHubIcon />
            </a>
          </Button>
          <Button variant="secondary" size="icon" asChild className="hidden md:inline-flex">
            <Link href="/account" aria-label={t('account')}>
              <CircleUserRound aria-hidden />
            </Link>
          </Button>
          <div className="md:hidden">
            <Suspense>
              <MobileMenu />
            </Suspense>
          </div>
        </div>
      </div>
    </header>
  );
}
