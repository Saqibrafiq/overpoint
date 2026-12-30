'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, UserPlus } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { copyText } from '@/shared/lib/copy-text';
import { Button } from '@/shared/ui/button';
import { notify } from '@/shared/ui/feedback/notify';
import { TextField } from '@/shared/ui/text-field';
import { useClubAction } from '../hooks/use-club-action';
import { invitationSchema } from '../schemas';
import { useClub } from './club-context';
import { EditDialog } from './edit-dialog';
import { RoleField } from './role-field';
import { SaveForm } from './save-form';

/** The link can't be shown again, because only its hash is stored. */
function InvitationLink({ link }: { link: string }) {
  const t = useTranslations('club.invite');
  const field = useRef<HTMLInputElement>(null);

  // The form with the focused button is gone, so the focus moves to what replaced it.
  useEffect(() => {
    field.current?.focus();
  }, []);

  async function copy() {
    if (await copyText(link)) notify.success(t('copied'));
    else notify.error(t('copyFailed'));
  }

  return (
    <div className="flex flex-col gap-4">
      <TextField
        label={t('link')}
        readOnly
        ref={field}
        value={link}
        onFocus={(event) => {
          event.target.select();
        }}
      />
      <Button size="lg" onClick={() => void copy()}>
        <Copy aria-hidden />
        {t('copy')}
      </Button>
      <p className="text-sm text-fg-muted">{t('linkHint')}</p>
    </div>
  );
}

function InviteForm({ onInvited }: { onInvited: (token: string) => void }) {
  const t = useTranslations('club.invite');
  const { club, actions } = useClub();
  const { save, ...status } = useClubAction();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(invitationSchema),
    mode: 'onBlur',
    defaultValues: { email: '', role: 'member' as const },
  });

  const submit = handleSubmit((invitation) => {
    save(() => actions.invite(club.id, invitation), onInvited);
  });

  return (
    <SaveForm onSubmit={submit} submitLabel={t('create')} {...status}>
      <TextField
        label={t('email')}
        type="email"
        autoComplete="off"
        error={formState.errors.email && t('invalid')}
        {...register('email')}
      />
      <RoleField {...register('role')} />
    </SaveForm>
  );
}

/** The form, and then the link to send. */
function InviteSteps() {
  const locale = useLocale();
  const [token, setToken] = useState<string>();

  if (!token) return <InviteForm onInvited={setToken} />;
  return <InvitationLink link={`${window.location.origin}/${locale}/invitation?token=${token}`} />;
}

export function InviteDialog() {
  const t = useTranslations('club.invite');

  return (
    <EditDialog
      title={t('title')}
      description={t('description')}
      trigger={
        <Button variant="secondary">
          <UserPlus aria-hidden />
          {t('action')}
        </Button>
      }
    >
      {() => <InviteSteps />}
    </EditDialog>
  );
}
