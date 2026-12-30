import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';

const badgeVariants = cva(
  'inline-flex h-6 items-center gap-1 rounded-xs px-2 text-xs font-medium whitespace-nowrap [&_svg]:size-3',
  {
    variants: {
      tone: {
        neutral: 'bg-subtle text-fg-muted',
        accent: 'bg-accent-subtle text-fg-accent',
        'team-a': 'bg-team-a-subtle text-fg-team-a',
        'team-b': 'bg-team-b-subtle text-fg-team-b',
        danger: 'bg-danger-subtle text-fg-danger',
        ai: 'bg-ai-subtle text-fg-ai',
        success: 'bg-success-subtle text-fg-success',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
);

type BadgeProps = ComponentProps<'span'> & VariantProps<typeof badgeVariants>;

export function Badge({ className, tone, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ tone }), className)} {...props} />;
}
