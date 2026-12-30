import { cn } from '@/shared/lib/cn';
import { teamCode } from '@/shared/lib/team-code';

interface TeamMonogramProps {
  team: string;
  /** Team A bats first. The colour is backed by a shape: a circle for A, a diamond for B. */
  side: 'a' | 'b';
  className?: string;
}

/** Always next to the team's full name, so screen readers skip it. */
export function TeamMonogram({ team, side, className }: TeamMonogramProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'relative flex size-7 shrink-0 items-center justify-center rounded-xs border-2 border-current font-mono text-monogram font-semibold',
        side === 'a' ? 'bg-team-a-subtle text-fg-team-a' : 'bg-team-b-subtle text-fg-team-b',
        className,
      )}
    >
      {teamCode(team)}
      <span
        className={cn(
          'absolute -top-0.5 -right-0.5 size-1.5 bg-current',
          side === 'a' ? 'rounded-full' : 'rotate-45',
        )}
      />
    </span>
  );
}
