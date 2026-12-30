import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

interface OverStripProps {
  title: string;
  /** Who bowled the over. */
  subtitle: string;
  /** Such as "9 runs". */
  summary: string;
  /** Ball markers, each in an `<li>`. */
  children: ReactNode;
  /** The over the replay is in. */
  isCurrent?: boolean;
}

/** One over in a line: who bowled it, its balls and what it cost. */
export function OverStrip({ title, subtitle, summary, children, ...options }: OverStripProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-2 items-center gap-x-4 gap-y-3 rounded-md px-3 py-3 md:flex md:px-4',
        options.isCurrent && 'bg-subtle',
      )}
    >
      <div className="min-w-0 text-sm md:w-32 md:shrink-0">
        <h3 className="truncate font-sans font-medium">{title}</h3>
        <p className="truncate text-fg-muted">{subtitle}</p>
      </div>
      <ol className="order-last col-span-2 flex min-w-0 flex-1 flex-wrap items-center gap-2 md:order-none">
        {children}
      </ol>
      <p className="justify-self-end text-right font-mono text-mono-sm text-fg-muted">{summary}</p>
    </div>
  );
}
