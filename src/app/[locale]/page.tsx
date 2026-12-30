import { useTranslations } from 'next-intl';
import { Link } from '@/shared/i18n/navigation';
import { routing } from '@/shared/i18n/routing';

export default function HomePage() {
  const t = useTranslations('home');
  const languages = useTranslations('common.languages');

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">{t('title')}</h1>
      <p>{t('tagline')}</p>
      <nav aria-label={languages('label')} className="flex gap-4">
        {routing.locales.map((locale) => (
          <Link key={locale} href="/" locale={locale} lang={locale} className="p-2 underline">
            {languages(locale)}
          </Link>
        ))}
      </nav>
    </main>
  );
}
