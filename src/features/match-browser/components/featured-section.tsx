import { ArrowRight } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { getFeaturedMatches } from '../server/queries';
import { FeaturedGrid } from './featured-grid';

export async function FeaturedSection() {
  const [t, featured] = await Promise.all([getTranslations('home.featured'), getFeaturedMatches()]);

  return (
    <section aria-labelledby="featured" className="flex flex-col gap-5">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="hidden text-overline text-fg-muted md:block">{t('overline')}</p>
          <h2 id="featured" className="text-h2">
            {t('title')}
          </h2>
        </div>
        <Button variant="ghost" asChild>
          <Link href="/#matches">
            <ArrowRight aria-hidden />
            {t('viewAll')}
          </Link>
        </Button>
      </div>
      <FeaturedGrid featured={featured} />
    </section>
  );
}

/** The featured matches as a way forward from the not-found page. */
export async function FeaturedSuggestions() {
  const [t, featured] = await Promise.all([
    getTranslations('errors.pages.notFound'),
    getFeaturedMatches(),
  ]);

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 md:px-6">
      <h2 className="text-h4">{t('suggestions')}</h2>
      <FeaturedGrid featured={featured} />
    </section>
  );
}
