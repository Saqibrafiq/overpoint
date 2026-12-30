import { type ComponentProps, useId } from 'react';
import { FieldError } from './feedback/field-error';
import { Input } from './input';

interface TextFieldProps extends ComponentProps<'input'> {
  label: string;
  error?: string | undefined;
}

/** A text input with its label and its error message. */
export function TextField({ label, error, ...props }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Input id={id} aria-invalid={Boolean(error)} aria-describedby={errorId} {...props} />
      <FieldError id={errorId} message={error} />
    </div>
  );
}
