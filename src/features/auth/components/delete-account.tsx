'use client';

import { Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from '@/shared/i18n/navigation';
import type { ActionResult } from '@/shared/lib/action-result';
import { useAction } from '@/shared/lib/use-action';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/shared/ui/dialog';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { notify } from '@/shared/ui/feedback/notify';

/** Asks once more before deleting, because it can't be undone. */
export function DeleteAccount({ deleteAccount }: { deleteAccount: () => Promise<ActionResult> }) {
  const t = useTranslations('auth.account.delete');
  const errors = useTranslations('errors.messages');
  const router = useRouter();
  const { run, isPending, error } = useAction();

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="danger">
          <Trash2 aria-hidden />
          {t('action')}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{t('confirmTitle')}</DialogTitle>
        <DialogDescription>{t('confirmDescription')}</DialogDescription>
        <Button
          variant="danger"
          size="lg"
          disabled={isPending}
          onClick={() => {
            run(deleteAccount, () => {
              notify.success(t('done'));
              router.push('/');
            });
          }}
        >
          {t('confirm')}
        </Button>
        <FieldError id="delete-error" message={error && errors(error.messageKey)} />
      </DialogContent>
    </Dialog>
  );
}
