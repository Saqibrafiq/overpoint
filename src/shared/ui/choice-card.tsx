import { Check, Lock } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

type ChoiceProps = Omit<ComponentProps<'input'>, 'type'> & { type: 'radio' | 'checkbox' };

const choiceStyle =
  'group relative flex rounded-md border bg-surface outline-2 outline-offset-2 outline-transparent transition-colors has-checked:border-primary has-checked:bg-accent-subtle has-checked:ring-1 has-checked:ring-primary has-focus-visible:outline-focus';

interface ChoiceCardProps extends Omit<ChoiceProps, 'title'> {
  title: string;
  description?: string;
  /** Such as the place in the batting order. */
  children?: ReactNode;
}

/** One of several choices, with a line that explains it. Use it like a radio button or checkbox. */
export function ChoiceCard({ title, description, children, ...props }: ChoiceCardProps) {
  const Icon = props.disabled ? Lock : Check;
  return (
    <label
      className={cn(
        choiceStyle,
        'min-h-15 items-center gap-3 px-4 py-2 has-disabled:bg-canvas has-disabled:text-fg-muted',
      )}
    >
      <input className="sr-only" {...props} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="font-medium break-words">{title}</span>
        {description && <span className="text-sm break-words text-fg-muted">{description}</span>}
      </span>
      {children}
      <span
        aria-hidden
        className="flex size-6 shrink-0 items-center justify-center rounded-full border border-line-strong text-fg-on-primary group-has-checked:border-primary group-has-checked:bg-primary group-has-disabled:text-fg-muted"
      >
        <Icon
          className={cn('size-3.5', !props.disabled && 'invisible group-has-checked:visible')}
        />
      </span>
    </label>
  );
}

interface ChoiceTileProps extends ChoiceProps {
  icon: ReactNode;
  children: ReactNode;
}

/** A large choice with a picture. */
export function ChoiceTile({ icon, children, ...props }: ChoiceTileProps) {
  return (
    <label
      className={cn(
        choiceStyle,
        'min-h-36 flex-1 flex-col items-center justify-center gap-3 p-3 text-center font-medium',
      )}
    >
      <input className="sr-only" {...props} />
      <span className="text-fg-muted group-has-checked:text-fg-accent [&_svg]:size-7">{icon}</span>
      <span className="max-w-full break-words">{children}</span>
    </label>
  );
}

/** A short choice, side by side with the others. */
export function ChoiceButton({ children, ...props }: ChoiceProps) {
  return (
    <label className="relative flex h-14 flex-1 items-center justify-center rounded-md border border-line-strong bg-subtle px-2 text-center text-sm font-medium outline-2 outline-offset-2 outline-transparent transition-colors hover:bg-hover has-checked:border-primary has-checked:bg-primary has-checked:text-fg-on-primary has-focus-visible:outline-focus">
      <input className="sr-only" {...props} />
      {children}
    </label>
  );
}
