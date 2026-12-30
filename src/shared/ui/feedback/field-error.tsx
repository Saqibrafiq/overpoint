import { TriangleAlert } from 'lucide-react';

interface FieldErrorProps {
  /** Put the same id in the input's `aria-describedby`. */
  id: string;
  message?: string | undefined;
}

/** A problem with one input. The container always exists, so screen readers announce changes. */
export function FieldError({ id, message }: FieldErrorProps) {
  return (
    <p id={id} role="status" className="text-sm text-fg-danger">
      {message && (
        <span className="flex items-center gap-2">
          <TriangleAlert aria-hidden className="size-4 shrink-0" />
          {message}
        </span>
      )}
    </p>
  );
}
