import { cn } from '@/shared/lib/cn';
import { TeamMonogram } from './team-monogram';

interface TeamScoreProps {
  team: string;
  side: 'a' | 'b';
  score?: { runs: number; wickets: number; overs: string } | undefined;
  /** Shown instead of a score if the team never batted. */
  noScore: string;
  /** Dims the losing side. The result is always written out as well. */
  isDimmed?: boolean;
  /** Overs are left out where space is short. */
  showOvers?: boolean;
}

const allOut = 10;

/** One team's line: monogram, name and score. */
export function TeamScore({ team, side, score, noScore, ...options }: TeamScoreProps) {
  const { isDimmed = false, showOvers = true } = options;
  return (
    <span
      className={cn('flex items-center gap-3', isDimmed ? 'text-fg-muted' : 'font-medium text-fg')}
    >
      <TeamMonogram team={team} side={side} />
      <span className="min-w-0 flex-1 truncate">{team}</span>
      {score ? (
        <span className="font-mono whitespace-nowrap">
          {score.runs}
          {score.wickets < allOut && `/${String(score.wickets)}`}
          {showOvers && (
            <span className="pl-2 text-mono-sm font-normal text-fg-muted">({score.overs})</span>
          )}
        </span>
      ) : (
        <span className="text-xs font-normal text-fg-muted">{noScore}</span>
      )}
    </span>
  );
}
