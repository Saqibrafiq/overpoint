import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'h-12 w-full rounded-sm border border-line-strong bg-subtle px-4 text-base text-fg focus-ring placeholder:text-fg-faint disabled:opacity-40 aria-invalid:border-fg-danger',
        className,
      )}
      {...props}
    />
  );
}
