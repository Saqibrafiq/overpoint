'use client';

import { Download, LogOut } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useRouter } from '@/shared/i18n/navigation';
import type { ActionResult } from '@/shared/lib/action-result';
import { useAction } from '@/shared/lib/use-action';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { DeleteAccount } from './delete-account';

interface RowProps {
  title: string;
  description: string;
  action: ReactNode;
}

function Row({ title, description, action }: RowProps) {
  return (
    <div className="flex flex-col gap-4 border-t pt-6 first:border-t-0 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <h2 className="text-h4">{title}</h2>
        <p className="text-sm break-words text-fg-muted">{description}</p>
      </div>
      {action}
    </div>
  );
}

interface AccountDetailsProps {
  email: string;
  signOut: () => Promise<ActionResult>;
  deleteAccount: () => Promise<ActionResult>;
}

export function AccountDetails({ email, signOut, deleteAccount }: AccountDetailsProps) {
  const t = useTranslations('auth.account');
  const errors = useTranslations('errors.messages');
  const router = useRouter();
  const { run, isPending, error } = useAction();

  return (
    <Card className="gap-6">
      <Row
        title={t('signedIn')}
        description={email}
        action={
          <Button
            variant="secondary"
            disabled={isPending}
            onClick={() => {
              run(signOut, () => {
                router.push('/');
              });
            }}
          >
            <LogOut aria-hidden />
            {t('signOut')}
          </Button>
        }
      />
      <Row
        title={t('export.title')}
        description={t('export.description')}
        action={
          <Button variant="secondary" asChild>
            <a href="/api/account/export" download>
              <Download aria-hidden />
              {t('export.action')}
            </a>
          </Button>
        }
      />
      <Row
        title={t('delete.title')}
        description={t('delete.description')}
        action={<DeleteAccount deleteAccount={deleteAccount} />}
      />
      <FieldError id="account-error" message={error && errors(error.messageKey)} />
    </Card>
  );
}
