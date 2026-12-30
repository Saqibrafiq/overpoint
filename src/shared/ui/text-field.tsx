import { type ComponentProps, type ReactNode, useId } from 'react';
import { cn } from '@/shared/lib/cn';
import { controlStyle, Field, type FieldProps } from './field';
import { Input } from './input';

/** A text input with its label and its error message. */
export function TextField({ label, error, ...props }: ComponentProps<'input'> & FieldProps) {
  return (
    <Field label={label} error={error}>
      {(control) => <Input {...control} {...props} />}
    </Field>
  );
}

interface SuggestFieldProps extends ComponentProps<'input'>, FieldProps {
  icon: ReactNode;
  suggestions: readonly string[];
}

/** Free text, with what was typed before as suggestions. */
export function SuggestField({ label, error, icon, suggestions, ...props }: SuggestFieldProps) {
  const listId = useId();
  return (
    <Field label={label} error={error}>
      {(control) => (
        <div className="relative">
          <Input
            list={listId}
            autoComplete="off"
            className="pr-12 [&::-webkit-calendar-picker-indicator]:hidden!"
            {...control}
            {...props}
          />
          <datalist id={listId}>
            {suggestions.map((suggestion) => (
              <option key={suggestion} value={suggestion} />
            ))}
          </datalist>
          <span className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2 text-fg-muted [&_svg]:size-5">
            {icon}
          </span>
        </div>
      )}
    </Field>
  );
}

/** For several lines of text. */
export function TextAreaField({ label, error, ...props }: ComponentProps<'textarea'> & FieldProps) {
  return (
    <Field label={label} error={error}>
      {(control) => <textarea className={cn(controlStyle, 'py-3')} {...control} {...props} />}
    </Field>
  );
}
