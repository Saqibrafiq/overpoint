'use client';

import { Slider as SliderPrimitive } from 'radix-ui';
import { cn } from '@/shared/lib/cn';

interface SliderProps {
  label: string;
  value: number;
  max: number;
  /** What the value means, for screen readers. */
  valueText: string;
  onValueChange: (value: number) => void;
  className?: string;
}

/** A position from 0 to a maximum, in whole steps. */
export function Slider({ label, value, max, valueText, onValueChange, className }: SliderProps) {
  return (
    <SliderPrimitive.Root
      value={[value]}
      max={max}
      onValueChange={([next]) => {
        if (next !== undefined) onValueChange(next);
      }}
      className={cn('relative flex h-6 w-full touch-none items-center select-none', className)}
    >
      <SliderPrimitive.Track className="relative h-1.5 w-full grow cursor-pointer overflow-hidden rounded-full bg-hover">
        <SliderPrimitive.Range className="absolute h-full bg-primary" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        aria-label={label}
        aria-valuetext={valueText}
        className="block size-5 cursor-grab rounded-full border-4 border-primary bg-surface focus-ring active:cursor-grabbing"
      />
    </SliderPrimitive.Root>
  );
}
