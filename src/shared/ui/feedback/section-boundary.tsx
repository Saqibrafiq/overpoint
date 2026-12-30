'use client';

import { type ReactNode, useState } from 'react';
import { ErrorBoundary, type FallbackProps } from 'react-error-boundary';
import { useErrorReport } from '@/shared/lib/use-error-report';
import { SectionError } from './section-error';

interface SectionBoundaryProps {
  /** Feature name, stored with the error report. */
  feature: string;
  title?: string;
  description?: string;
  children: ReactNode;
}

type FallbackPanelProps = Pick<FallbackProps, 'error' | 'resetErrorBoundary'> &
  Omit<SectionBoundaryProps, 'children'> & { afterRetry: boolean };

function FallbackPanel(props: FallbackPanelProps) {
  const { error, resetErrorBoundary, feature, afterRetry, ...copy } = props;
  const reference = useErrorReport(error, feature);

  return (
    <SectionError
      {...copy}
      reference={reference}
      onRetry={resetErrorBoundary}
      focusHeading={afterRetry}
    />
  );
}

/** Keeps a crash inside one feature section from taking down the page. */
export function SectionBoundary({ children, ...props }: SectionBoundaryProps) {
  const [retried, setRetried] = useState(false);

  return (
    <ErrorBoundary
      onReset={() => {
        setRetried(true);
      }}
      fallbackRender={(fallback) => (
        <FallbackPanel
          {...props}
          error={fallback.error}
          resetErrorBoundary={fallback.resetErrorBoundary}
          afterRetry={retried}
        />
      )}
    >
      {children}
    </ErrorBoundary>
  );
}
