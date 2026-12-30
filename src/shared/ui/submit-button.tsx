import type { ReactNode } from 'react';
import { Button } from './button';

interface SubmitButtonProps {
  isPending: boolean;
  className?: string;
  children: ReactNode;
}

/** Sends a form that checks its fields when they lose the focus. */
export function SubmitButton({ isPending, className, children }: SubmitButtonProps) {
  return (
    <Button
      type="submit"
      size="lg"
      className={className}
      disabled={isPending}
      // Keeps the focus in the field. Leaving it could show an error, which would push the
      // button away in the middle of the click.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
    >
      {children}
    </Button>
  );
}
