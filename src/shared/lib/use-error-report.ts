'use client';

import { useEffect, useState } from 'react';
import { createReference, reportError, shouldReport } from './report';

/**
 * Reports an error once its error screen is on the page, and returns the reference code to show.
 * Reporting while rendering would send duplicates, because React may render a fallback repeatedly.
 */
export function useErrorReport(error: unknown, feature: string) {
  const [reference] = useState(createReference);

  useEffect(() => {
    reportError(error, { feature }, reference);
  }, [error, feature, reference]);

  return shouldReport(error) ? reference : undefined;
}
