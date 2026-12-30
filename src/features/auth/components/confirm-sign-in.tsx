'use client';

import { ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { Link } from '@/shared/i18n/navigation';
import type { ActionResult } from '@/shared/lib/action-result';
import { useAction } from '@/shared/lib/use-action';
import { Button } from '@/shared/ui/button';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { StepCard } from '@/shared/ui/step-card';

interface ConfirmSignInProps {
  /** Signs in with the token of the link. */
  confirmLink: () => Promise<ActionResult>;
  /** A path of this app, with its language. */
  returnPath: string;
}

/** Where the link in the email leads. Signing in takes a click, because mail scanners open links. */
export function ConfirmSignIn({ confirmLink, returnPath }: ConfirmSignInProps) {
  const t = useTranslations('auth.confirm');
  const errors = useTranslations('errors.messages');
  const router = useRouter();
  const { run, isPending, error } = useAction();

  return (
    <StepCard icon={<ShieldCheck aria-hidden />} title={t('title')} description={t('description')}>
      <div className="flex flex-col gap-4">
        {error?.kind === 'validation' ? (
          <Button size="lg" asChild>
            <Link href={{ pathname: '/sign-in', query: { next: returnPath } }}>{t('newLink')}</Link>
          </Button>
        ) : (
          <Button
            size="lg"
            disabled={isPending}
            onClick={() => {
              run(confirmLink, () => {
                router.replace(returnPath);
              });
            }}
          >
            {t('submit')}
          </Button>
        )}
        <FieldError id="confirm-error" message={error && errors(error.messageKey)} />
      </div>
    </StepCard>
  );
}
