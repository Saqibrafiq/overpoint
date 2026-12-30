'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from '@/shared/i18n/navigation';
import type { ActionResult } from './action-result';
import { useAction } from './use-action';

/**
 * Runs an action, then loads the page's data again. Pages that already show what was saved can
 * turn that off. If their address has changed since they were loaded, it would also reset them.
 */
export function useSave({ reloads = true } = {}) {
  const errors = useTranslations('errors.messages');
  const router = useRouter();
  const { run, isPending, error } = useAction();

  function save<Data>(action: () => Promise<ActionResult<Data>>, onSuccess?: (data: Data) => void) {
    run(action, (data) => {
      if (reloads) router.refresh();
      onSuccess?.(data);
    });
  }

  return { save, isPending, errorMessage: error && errors(error.messageKey) };
}
