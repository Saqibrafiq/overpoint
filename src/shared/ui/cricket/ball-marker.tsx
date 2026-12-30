import { cva } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';

export interface BallMark {
  kind: 'dot' | 'runs' | 'four' | 'six' | 'wicket' | 'extra';
  /** One to three characters, such as 4, W or 2wd. */
  label: string;
}

interface BallMarkerProps {
  mark: BallMark;
  /** The ball the replay is at. */
  isCurrent?: boolean;
  className?: string;
}

const markerVariants = cva(
  'flex size-8 shrink-0 items-center justify-center rounded-full font-mono text-mono-sm font-semibold',
  {
    variants: {
      kind: {
        dot: 'bg-subtle text-fg-muted',
        runs: 'bg-subtle text-fg',
        four: 'border-2 border-fg-accent bg-accent-subtle text-fg-accent',
        six: 'bg-primary text-fg-on-primary',
        wicket: 'bg-chart-wicket text-canvas',
        extra: 'border-2 border-dashed border-line-strong text-xs text-fg-muted',
      },
      isCurrent: { true: 'ring-2 ring-focus ring-offset-2 ring-offset-surface' },
    },
  },
);

/** One ball of an over. Always next to a text that says what happened. */
export function BallMarker({ mark, isCurrent = false, className }: BallMarkerProps) {
  return (
    <span aria-hidden className={cn(markerVariants({ kind: mark.kind, isCurrent }), className)}>
      {mark.label}
    </span>
  );
}

/** A ball that has not been bowled yet. */
export function BallToCome() {
  return (
    <span
      aria-hidden
      className="size-8 shrink-0 rounded-full border-2 border-dashed border-line-strong"
    />
  );
}
