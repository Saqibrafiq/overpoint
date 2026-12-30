import type { ReactNode, Ref } from 'react';
import { cn } from '@/shared/lib/cn';

interface StatePanelProps {
  icon: ReactNode;
  tone?: 'neutral' | 'danger';
  title: string;
  description: string;
  /** Always offer a way forward: a button or link. */
  action?: ReactNode;
  /** Follows the headings above it. */
  headingLevel?: 'h1' | 'h2' | 'h3';
  headingRef?: Ref<HTMLHeadingElement>;
  children?: ReactNode;
}

/** Shared layout of the empty and error states inside a card. */
export function StatePanel({
  icon,
  tone = 'neutral',
  headingRef,
  headingLevel: Heading = 'h3',
  ...content
}: StatePanelProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
      <span
        className={cn(
          'flex size-14 items-center justify-center rounded-md [&_svg]:size-6',
          tone === 'danger' ? 'bg-danger-subtle text-fg-danger' : 'bg-subtle text-fg-muted',
        )}
      >
        {icon}
      </span>
      <Heading ref={headingRef} tabIndex={-1} className="text-h4 focus-ring">
        {content.title}
      </Heading>
      <p className="max-w-sm text-sm text-fg-muted">{content.description}</p>
      {content.action}
      {content.children}
    </div>
  );
}
