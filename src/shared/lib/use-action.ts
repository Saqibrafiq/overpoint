'use client';

import { useState, useTransition } from 'react';
import type { ActionResult } from './action-result';

type Failure = Extract<ActionResult, { ok: false }>['error'];

/** Runs server actions from the browser, with a pending state and the last error. */
export function useAction() {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<Failure>();

  function run<Data>(action: () => Promise<ActionResult<Data>>, onSuccess: (data: Data) => void) {
    startTransition(async () => {
      // The action itself never throws, so this means that the server wasn't reached.
      const result = await action().catch((): ActionResult<Data> => ({
        ok: false,
        error: { kind: 'network', messageKey: 'network' },
      }));
      startTransition(() => {
        setError(result.ok ? undefined : result.error);
        if (result.ok) onSuccess(result.data);
      });
    });
  }

  return { run, isPending, error };
}
