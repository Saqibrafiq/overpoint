import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

/** Placeholder shape. Size it like the content it stands for; announce loading on the parent. */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div aria-hidden className={cn('animate-pulse rounded-xs bg-subtle', className)} {...props} />
  );
}
