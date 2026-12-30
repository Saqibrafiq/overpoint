import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 font-medium whitespace-nowrap transition-colors focus-ring disabled:pointer-events-none disabled:opacity-40 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-fg-on-primary hover:bg-primary-hover',
        secondary: 'border border-line-strong bg-subtle text-fg hover:bg-hover',
        ghost: 'text-fg hover:bg-subtle',
        danger: 'bg-danger-subtle text-fg-danger hover:bg-hover',
      },
      size: {
        sm: 'h-8 rounded-sm px-3 text-sm [&_svg]:size-4',
        md: 'h-10 rounded-sm px-4 text-sm [&_svg]:size-4',
        lg: 'h-12 rounded-sm px-5 text-base [&_svg]:size-5',
        icon: 'size-9 rounded-sm [&_svg]:size-4',
        'icon-lg': 'size-11 rounded-sm [&_svg]:size-5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Styles the child element, such as a link, as a button. */
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className);
  if (asChild) return <Slot.Root className={classes} {...props} />;
  return <button type="button" className={classes} {...props} />;
}
