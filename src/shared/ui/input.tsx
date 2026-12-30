import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { controlStyle } from './field';

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(controlStyle, 'h-12', className)} {...props} />;
}
