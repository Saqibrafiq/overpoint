import { type ComponentProps, useId } from 'react';
import { FieldError } from './feedback/field-error';
import type { FieldProps } from './field';

/** Something to confirm. The label is part of the area that can be tapped. */
export function CheckboxField({ label, error, ...props }: ComponentProps<'input'> & FieldProps) {
  const errorId = useId();

  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-start gap-3 py-1 text-sm">
        <input
          type="checkbox"
          className="size-5 shrink-0 rounded-xs accent-primary focus-ring"
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          {...props}
        />
        {label}
      </label>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
