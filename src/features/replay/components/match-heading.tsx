import { Calendar, ChevronLeft, ChevronRight, MapPin } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Link } from '@/shared/i18n/navigation';
import { formatDate } from '@/shared/lib/format-date';
import type { MatchFile } from '@/shared/match-data/schema';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';

interface MatchHeadingProps {
  match: MatchFile;
  /** Actions beside the title. */
  children?: ReactNode;
}

const overs = { T20: 20, ODI: 50 };

function Breadcrumbs({ match }: { match: MatchFile }) {
  const t = useTranslations('replay');
  const { competition, stage } = match;
  const filter = competition && { pathname: '/', query: { competition }, hash: 'matches' };

  return (
    <nav aria-label={t('breadcrumbs')} className="hidden text-sm text-fg-muted md:block">
      <ol className="flex flex-wrap items-center gap-2 [&_svg]:size-3.5">
        <li>
          <Link href="/#matches" className="rounded-xs focus-ring hover:text-fg">
            {t('matches')}
          </Link>
        </li>
        {filter && (
          <li className="flex items-center gap-2">
            <ChevronRight aria-hidden />
            <Link href={filter} className="rounded-xs focus-ring hover:text-fg">
              {competition}
            </Link>
          </li>
        )}
        {stage && (
          <li className="flex items-center gap-2">
            <ChevronRight aria-hidden />
            <span className="text-fg">{stage}</span>
          </li>
        )}
      </ol>
    </nav>
  );
}

function Facts({ match }: { match: MatchFile }) {
  const t = useTranslations();
  const locale = useLocale();
  return (
    <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-fg-muted [&_svg]:size-4 [&_svg]:shrink-0">
      <li className="flex items-center gap-1.5">
        <Calendar aria-hidden />
        {formatDate(match.date, locale)}
      </li>
      <li className="flex items-center gap-1.5">
        <MapPin aria-hidden />
        {match.venue}
      </li>
      <li className="flex gap-1.5">
        <Badge>{t('replay.format', { format: match.format, overs: overs[match.format] })}</Badge>
        {match.gender === 'female' && <Badge>{t('matches.women')}</Badge>}
      </li>
    </ul>
  );
}

/** Who played, when and where. */
export function MatchHeading({ match, children }: MatchHeadingProps) {
  const t = useTranslations();
  const first = match.innings[0]?.team ?? 0;
  const [batting, bowling] = [match.teams[first], match.teams[first === 0 ? 1 : 0]];

  return (
    <header className="flex flex-col gap-3">
      <Breadcrumbs match={match} />
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 max-md:flex-nowrap max-md:items-start">
        <div className="flex min-w-0 items-start gap-1">
          <Button variant="ghost" size="icon" asChild className="-ml-2 md:hidden">
            <Link href="/#matches" aria-label={t('replay.back')}>
              <ChevronLeft aria-hidden />
            </Link>
          </Button>
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-h3 text-balance md:text-h1">
              {t('cricket.title', { first: batting, second: bowling })}
            </h1>
            <p className="text-sm text-fg-muted md:hidden">
              {[match.competition, match.stage].filter(Boolean).join(' · ')}
            </p>
            <Facts match={match} />
          </div>
        </div>
        <div className="flex shrink-0 gap-2">{children}</div>
      </div>
    </header>
  );
}
