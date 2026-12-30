import { useTranslations } from 'next-intl';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { MatchTransition } from '@/shared/ui/motion/match-transition';
import type { FeaturedTag } from '../domain/featured';
import { MatchBadges } from './match-badges';
import { useMatchDetails } from './match-details';
import { MatchLink, MatchPanel } from './match-link';
import { TeamLines } from './team-lines';

interface MatchCardProps {
  match: MatchSummary;
  tag: FeaturedTag;
}

/** A featured match and what makes it special. */
export function MatchCard({ match, tag }: MatchCardProps) {
  const t = useTranslations('matches.tags');
  const { date } = useMatchDetails(match);

  return (
    <MatchTransition id={match.id}>
      <MatchPanel className="flex h-full flex-col gap-4 rounded-lg p-5 md:p-6">
        <div className="flex items-start justify-between gap-3">
          <p className="text-overline text-fg-muted">
            {[match.competition, match.stage].filter(Boolean).join(' · ')}
          </p>
          <MatchBadges match={match} />
        </div>
        <TeamLines match={match} />
        <p className="text-sm font-medium text-fg-accent">{t(tag)}</p>
        <div className="mt-auto flex items-baseline justify-between gap-4 border-t pt-4">
          <MatchLink match={match} />
          <span className="font-mono text-mono-sm whitespace-nowrap text-fg-muted">{date}</span>
        </div>
      </MatchPanel>
    </MatchTransition>
  );
}
