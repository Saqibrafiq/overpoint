import { useTranslations } from 'next-intl';
import { Link } from '@/shared/i18n/navigation';
import { routing } from '@/shared/i18n/routing';
import { Button } from '@/shared/ui/button';
import { ThemeToggle } from '@/shared/ui/theme-toggle';

export default function HomePage() {
  const t = useTranslations('home');
  const languages = useTranslations('common.languages');

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-display">{t('title')}</h1>
      <p className="text-lg text-fg-muted">{t('tagline')}</p>
      <nav aria-label={languages('label')} className="flex gap-2">
        {routing.locales.map((locale) => (
          <Button key={locale} variant="ghost" asChild>
            <Link href="/" locale={locale} lang={locale}>
              {languages(locale)}
            </Link>
          </Button>
        ))}
      </nav>
      <ThemeToggle />
    </main>
  );
}
