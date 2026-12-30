import { ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/shared/lib/cn';
import { controlStyle, Field, type FieldProps } from './field';

interface SelectFieldProps extends ComponentProps<'select'>, FieldProps {
  options: readonly { value: string; label: string }[];
}

/** One choice from a list. Uses the browser's own list, which works best on phones. */
export function SelectField({ label, error, options, ...props }: SelectFieldProps) {
  return (
    <Field label={label} error={error}>
      {(control) => (
        <div className="relative">
          <select
            className={cn(controlStyle, 'h-12 appearance-none pr-12')}
            {...control}
            {...props}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value} className="bg-raised">
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden
            className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-fg-muted"
          />
        </div>
      )}
    </Field>
  );
}
