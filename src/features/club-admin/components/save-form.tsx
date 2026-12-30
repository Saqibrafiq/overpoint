'use client';

import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { SubmitButton } from '@/shared/ui/submit-button';

interface SaveFormProps {
  /** From react-hook-form. Shows errors and moves the focus to the first one. */
  onSubmit: () => Promise<void>;
  isPending: boolean;
  errorMessage: string | undefined;
  submitLabel?: string;
  children: ReactNode;
}

/** The frame of every form on the club page. */
export function SaveForm({ onSubmit, isPending, errorMessage, ...props }: SaveFormProps) {
  const t = useTranslations('club.form');

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void onSubmit();
      }}
    >
      {props.children}
      <SubmitButton isPending={isPending}>
        {isPending ? t('saving') : (props.submitLabel ?? t('save'))}
      </SubmitButton>
      <FieldError id="save-error" message={errorMessage} />
    </form>
  );
}
