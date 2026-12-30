import type { ComponentProps } from 'react';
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

/** For several lines of text. */
export function TextAreaField({ label, error, ...props }: ComponentProps<'textarea'> & FieldProps) {
  return (
    <Field label={label} error={error}>
      {(control) => <textarea className={cn(controlStyle, 'py-3')} {...control} {...props} />}
    </Field>
  );
}
