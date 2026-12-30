import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { links } from '@/shared/config/links';
import { Link } from '@/shared/i18n/navigation';
import { Logo } from './logo';

const linkClasses = 'rounded-xs text-sm text-fg-muted focus-ring transition-colors hover:text-fg';

function LinkGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p className="text-overline text-fg-muted">{title}</p>
      {children}
    </div>
  );
}

export function SiteFooter() {
  const t = useTranslations('common.site');

  return (
    <footer className="mt-16 border-t">
      <div className="mx-auto flex w-full max-w-7xl flex-col justify-between gap-8 px-4 py-8 md:flex-row md:px-6 md:py-10">
        <div className="flex max-w-lg flex-col gap-3">
          <Logo />
          <p className="text-sm text-fg-muted">
            {t.rich('attribution', {
              link: (chunks) => (
                <a href={links.cricsheet} className="rounded-xs underline focus-ring">
                  {chunks}
                </a>
              ),
            })}
          </p>
        </div>
        <div className="flex gap-12">
          <LinkGroup title={t('product')}>
            <Link href="/#matches" className={linkClasses}>
              {t('matches')}
            </Link>
          </LinkGroup>
          <LinkGroup title={t('project')}>
            <a href={links.github} className={linkClasses}>
              {t('github')}
            </a>
          </LinkGroup>
        </div>
      </div>
    </footer>
  );
}
