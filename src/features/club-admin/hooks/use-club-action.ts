'use client';

import { useTranslations } from 'next-intl';
import { useRouter } from '@/shared/i18n/navigation';
import type { ActionResult } from '@/shared/lib/action-result';
import { useAction } from '@/shared/lib/use-action';

/** Runs an action, then loads the page's data again. */
export function useClubAction() {
  const errors = useTranslations('errors.messages');
  const router = useRouter();
  const { run, isPending, error } = useAction();

  function save<Data>(action: () => Promise<ActionResult<Data>>, onSuccess?: (data: Data) => void) {
    run(action, (data) => {
      router.refresh();
      onSuccess?.(data);
    });
  }

  return { save, isPending, errorMessage: error && errors(error.messageKey) };
}
