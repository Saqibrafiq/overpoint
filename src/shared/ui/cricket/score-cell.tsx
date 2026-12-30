import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { TeamMonogram } from './team-monogram';

interface ScoreCellProps {
  team: string;
  side: 'a' | 'b';
  /** Such as 177/6. */
  score?: string | undefined;
  /** Overs and run rate, or why there is no score. */
  detail: ReactNode;
  /** The batting team stands out. */
  isActive?: boolean;
  badge?: ReactNode;
}

/** One team on the scoreboard. */
export function ScoreCell({ team, side, score, detail, ...options }: ScoreCellProps) {
  const { isActive = false, badge } = options;
  return (
    <div className="flex min-w-0 items-center gap-3 md:gap-4">
      <TeamMonogram team={team} side={side} size="lg" />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className={cn('truncate', isActive ? 'font-medium' : 'text-fg-muted')}>{team}</span>
          {badge}
        </p>
        {score !== undefined && (
          <p
            className={cn(
              'font-mono text-mono-lg font-semibold md:text-score',
              !isActive && 'text-fg-muted',
            )}
          >
            {score}
          </p>
        )}
        <p className="font-mono text-mono-sm text-fg-muted">{detail}</p>
      </div>
    </div>
  );
}
