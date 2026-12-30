'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { LogIn, MailCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import type { ActionResult } from '@/shared/lib/action-result';
import { useAction } from '@/shared/lib/use-action';
import { Button } from '@/shared/ui/button';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { StepCard } from '@/shared/ui/step-card';
import { SubmitButton } from '@/shared/ui/submit-button';
import { TextField } from '@/shared/ui/text-field';
import { signInSchema } from '../schemas';

interface SignInFormProps {
  /** Emails the sign-in link. */
  requestLink: (email: string) => Promise<ActionResult>;
}

/** Asks for the email address, then tells the user to look for the link. */
export function SignInForm({ requestLink }: SignInFormProps) {
  const t = useTranslations('auth');
  const errors = useTranslations('errors.messages');
  const [sentTo, setSentTo] = useState<string>();
  const [wasSent, setWasSent] = useState(false);
  const { run, isPending, error } = useAction();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(signInSchema),
    mode: 'onBlur',
    defaultValues: { email: '' },
  });

  if (sentTo) {
    return (
      <StepCard
        key="sent"
        isUpdate
        icon={<MailCheck aria-hidden />}
        title={t('checkEmail.title')}
        description={t.rich('checkEmail.description', {
          email: () => <strong className="font-medium break-words text-fg">{sentTo}</strong>,
        })}
      >
        <p className="text-sm text-fg-muted">{t('checkEmail.hint')}</p>
        <Button
          variant="secondary"
          size="lg"
          onClick={() => {
            setSentTo(undefined);
          }}
        >
          {t('checkEmail.back')}
        </Button>
      </StepCard>
    );
  }

  const submit = handleSubmit(({ email }) => {
    run(
      () => requestLink(email),
      () => {
        setSentTo(email);
        setWasSent(true);
      },
    );
  });

  return (
    <StepCard
      key="form"
      isUpdate={wasSent}
      icon={<LogIn aria-hidden />}
      title={t('signIn.title')}
      description={t('signIn.description')}
    >
      <form noValidate className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
        <TextField
          label={t('signIn.email')}
          type="email"
          autoComplete="email"
          placeholder={t('signIn.placeholder')}
          error={formState.errors.email && t('signIn.invalid')}
          {...register('email')}
        />
        <SubmitButton isPending={isPending}>
          {isPending ? t('signIn.sending') : t('signIn.submit')}
        </SubmitButton>
        <FieldError id="sign-in-error" message={error && errors(error.messageKey)} />
      </form>
    </StepCard>
  );
}
