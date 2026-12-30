import type { ComponentProps } from 'react';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import type { Step } from '../domain/steps';
import { useSetup } from './setup-context';

interface BackButtonProps extends ComponentProps<typeof Button> {
  /** Without a step to go back to, it leads to the list of matches. */
  to: Step | undefined;
  goTo: (step: Step) => void;
}

export function BackButton({ to, goTo, children, ...props }: BackButtonProps) {
  const { club } = useSetup();
  if (to) {
    return (
      <Button
        variant="ghost"
        onClick={() => {
          goTo(to);
        }}
        {...props}
      >
        {children}
      </Button>
    );
  }
  return (
    <Button variant="ghost" {...props} asChild>
      <Link href={`/club/${club.id}/matches`}>{children}</Link>
    </Button>
  );
}
