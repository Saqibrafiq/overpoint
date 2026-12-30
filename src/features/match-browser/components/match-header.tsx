import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link } from '@/shared/i18n/navigation';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { Button } from '@/shared/ui/button';
import { MatchBadges } from './match-badges';
import { useMatchDetails } from './match-details';
import { TeamLines } from './team-lines';

/** The top of a match page: who played, the scores and the result. */
export function MatchHeader({ match }: { match: MatchSummary }) {
  const t = useTranslations('matches');
  const { title, outcome, date } = useMatchDetails(match);
  const context = [match.competition, match.stage, match.venue, date].filter(Boolean);

  return (
    <header className="flex flex-col items-start gap-4">
      <Button variant="ghost" size="sm" asChild>
        <Link href="/#matches">
          <ArrowLeft aria-hidden />
          {t('detail.back')}
        </Link>
      </Button>
      <MatchBadges match={match} />
      <h1 className="text-h1 text-balance">{title}</h1>
      <p className="text-fg-muted">{context.join(' · ')}</p>
      <div className="flex w-full max-w-xl flex-col gap-3 rounded-lg border bg-surface p-5 md:p-7">
        <TeamLines match={match} />
        <p className="border-t pt-3 text-sm font-medium">{outcome}</p>
      </div>
    </header>
  );
}
