import type { ComponentProps } from 'react';
import { Link } from '@/shared/i18n/navigation';
import { cn } from '@/shared/lib/cn';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { matchTransitionTypes } from '@/shared/ui/motion/match-transition';
import { useMatchDetails } from './match-details';

/** A card that its MatchLink makes clickable as a whole. */
export function MatchPanel({ className, ...props }: ComponentProps<'article'>) {
  return (
    <article
      className={cn(
        'relative border bg-surface outline-2 outline-offset-2 outline-transparent transition-colors hover:border-line-strong has-focus-visible:outline-focus',
        className,
      )}
      {...props}
    />
  );
}

/** The result of a match as a link that covers the panel around it. */
export function MatchLink({ match }: { match: MatchSummary }) {
  const { title, date, outcome, href } = useMatchDetails(match);
  return (
    <Link
      href={href}
      transitionTypes={matchTransitionTypes}
      className="text-sm font-medium outline-none after:absolute after:inset-0"
    >
      <span className="sr-only">{`${title}, ${date}.`}</span> {outcome}
    </Link>
  );
}
