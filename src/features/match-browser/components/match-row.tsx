import type { MatchSummary } from '@/shared/match-data/index-schema';
import { MatchBadges } from './match-badges';
import { useMatchDetails } from './match-details';
import { MatchLink, MatchPanel } from './match-link';
import { TeamLines } from './team-lines';

/** One match in the list: a single line on wide screens, a small card on phones. */
export function MatchRow({ match }: { match: MatchSummary }) {
  const { date } = useMatchDetails(match);

  return (
    <MatchPanel className="grid grid-cols-2 items-center gap-x-5 gap-y-3 rounded-md px-5 py-4 lg:grid-cols-12">
      <span className="font-mono text-mono-sm whitespace-nowrap text-fg-muted">{date}</span>
      <div className="justify-self-end lg:order-1 lg:col-span-2 lg:justify-self-start">
        <MatchBadges match={match} />
      </div>
      <div className="col-span-2 lg:col-span-4">
        <TeamLines match={match} showOvers={false} />
      </div>
      <div className="col-span-2 flex min-w-0 flex-col text-sm lg:col-span-3">
        <span className="truncate font-medium">{match.competition}</span>
        <span className="truncate text-fg-muted">
          {[match.stage, match.venue].filter(Boolean).join(' · ')}
        </span>
      </div>
      <div className="col-span-2 lg:order-1 lg:text-right">
        <MatchLink match={match} />
      </div>
    </MatchPanel>
  );
}
