'use client';

import { Popover as PopoverPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

export const Popover = PopoverPrimitive.Root;
export const PopoverTrigger = PopoverPrimitive.Trigger;

/**
 * Focus returns to the trigger a moment after closing. By then the visitor may already have opened
 * another popover, which losing the focus would close again.
 */
function keepNewFocus(event: Event) {
  if (document.querySelector('[aria-haspopup=dialog][aria-expanded=true]')) event.preventDefault();
}

export function PopoverContent({
  className,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align="start"
        sideOffset={8}
        collisionPadding={16}
        onCloseAutoFocus={keepNewFocus}
        className={cn(
          'z-50 w-72 max-w-full rounded-md bg-raised shadow-raised data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}
