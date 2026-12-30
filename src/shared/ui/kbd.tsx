import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

/** A keyboard key. */
export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      className={cn(
        'inline-flex h-6 min-w-6 items-center justify-center rounded-xs border border-b-2 border-line-strong bg-subtle px-1.5 font-mono text-xs text-fg-muted',
        className,
      )}
      {...props}
    />
  );
}
