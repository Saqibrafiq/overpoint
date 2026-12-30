'use client';

import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { Button } from '../button';
import { StatePanel } from './state-panel';

interface SectionErrorProps {
  title?: string;
  description?: string;
  reference?: string | undefined;
  onRetry: () => void;
  /** Moves focus to the heading, for errors that follow an action such as a failed retry. */
  focusHeading?: boolean;
}

/** Replaces a section that failed. The rest of the page keeps working. */
export function SectionError({ focusHeading = false, reference, ...props }: SectionErrorProps) {
  const t = useTranslations();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusHeading) heading.current?.focus();
  }, [focusHeading]);

  return (
    <div role="alert">
      <StatePanel
        icon={<TriangleAlert aria-hidden />}
        tone="danger"
        headingRef={heading}
        title={props.title ?? t('errors.section.title')}
        description={props.description ?? t('errors.section.description')}
        action={
          <Button variant="secondary" onClick={props.onRetry}>
            {t('common.actions.tryAgain')}
          </Button>
        }
      >
        {reference && (
          <p className="text-xs text-fg-muted">
            {t('errors.reference.label')} <span className="font-mono">{reference}</span>
          </p>
        )}
      </StatePanel>
    </div>
  );
}
