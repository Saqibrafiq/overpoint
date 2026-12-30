import { type ReactNode, useId } from 'react';
import { FieldError } from './feedback/field-error';

/** The look of everything that people type or choose in. */
export const controlStyle =
  'w-full rounded-sm border border-line-strong bg-subtle px-4 text-base text-fg focus-ring placeholder:text-fg-faint disabled:opacity-40 aria-invalid:border-fg-danger';

export interface FieldProps {
  label: string;
  error?: string | undefined;
}

interface ControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby': string;
}

/** A label, a control and its error message, connected for screen readers. */
export function Field({
  label,
  error,
  children,
}: FieldProps & { children: (control: ControlProps) => ReactNode }) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children({ id, 'aria-invalid': Boolean(error), 'aria-describedby': errorId })}
      <FieldError id={errorId} message={error} />
    </div>
  );
}
