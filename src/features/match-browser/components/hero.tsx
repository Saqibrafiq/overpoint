import { Info, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/shared/i18n/navigation';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { serializeMatchQuery } from '../search-params';
import { SearchDialog } from './search-dialog';

const quickFilters = [
  { name: 'close', query: { result: 'close' } },
  { name: 'chase', query: { result: 'chase' } },
  { name: 'women', query: { format: 'T20', gender: 'female' } },
  { name: 'oneDay', query: { format: 'ODI' } },
] as const;

export function Hero() {
  const t = useTranslations('home');

  return (
    <section className="flex flex-col items-start gap-5 rounded-lg border bg-surface bg-hero p-5 md:gap-6 md:p-12">
      <Badge tone="accent">
        <Zap aria-hidden />
        {t('badge')}
      </Badge>
      <h1 className="text-display font-bold">
        {t.rich('title', {
          br: () => <br />,
          accent: (chunks) => <span className="text-fg-accent">{chunks}</span>,
        })}
      </h1>
      <p className="max-w-xl text-base text-fg-muted md:text-lg">{t('tagline')}</p>
      <div className="w-full max-w-2xl">
        <SearchDialog />
      </div>
      <nav aria-label={t('quickFilters.label')} className="flex flex-wrap gap-2">
        {quickFilters.map(({ name, query }) => (
          <Button key={name} variant="secondary" size="sm" className="rounded-full" asChild>
            <Link href={`${serializeMatchQuery('/', query)}#matches`}>
              {t(`quickFilters.${name}`)}
            </Link>
          </Button>
        ))}
      </nav>
      <p className="flex items-center gap-2 text-sm text-fg-muted">
        <Info aria-hidden className="size-4 shrink-0" />
        {t('data')}
      </p>
    </section>
  );
}
