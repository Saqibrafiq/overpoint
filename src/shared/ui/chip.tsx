import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

type ChipProps = Omit<ComponentProps<'button'>, 'aria-pressed'> & { selected?: boolean };

/** A filter or choice that is either on or off. */
export function Chip({ className, selected = false, ...props }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'inline-flex h-9 items-center gap-2 rounded-full border px-4 text-sm font-medium focus-ring transition-colors disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4',
        selected ? 'border-fg bg-fg text-canvas' : 'bg-subtle text-fg hover:bg-hover',
        className,
      )}
      {...props}
    />
  );
}
