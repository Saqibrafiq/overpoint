import { cn } from '@/shared/lib/cn';
import { teamCode } from '@/shared/lib/team-code';

interface TeamMonogramProps {
  team: string;
  /** Team A bats first. The colour is backed by a shape: a circle for A, a diamond for B. */
  side: 'a' | 'b';
  /** Large on the scoreboard. */
  size?: 'sm' | 'lg';
}

/** Always next to the team's full name, so screen readers skip it. */
export function TeamMonogram({ team, side, size = 'sm' }: TeamMonogramProps) {
  return (
    <span
      aria-hidden
      className={cn(
        'relative flex shrink-0 items-center justify-center border-2 border-current font-mono font-semibold',
        size === 'sm'
          ? 'size-7 rounded-xs text-monogram'
          : 'size-10 rounded-sm text-xs md:size-14 md:rounded-md md:text-base',
        side === 'a' ? 'bg-team-a-subtle text-fg-team-a' : 'bg-team-b-subtle text-fg-team-b',
      )}
    >
      {teamCode(team)}
      <span
        className={cn(
          'absolute bg-current',
          size === 'sm' ? '-top-0.5 -right-0.5 size-1.5' : 'top-0 right-0 size-1.5 md:size-2.5',
          side === 'a' ? 'rounded-full' : 'rotate-45',
        )}
      />
    </span>
  );
}
