'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { UserMinus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useRouter } from '@/shared/i18n/navigation';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { notify } from '@/shared/ui/feedback/notify';
import { useClubAction } from '../hooks/use-club-action';
import { roleSchema } from '@/shared/lib/schemas';
import type { Member } from '../server/members';
import { useClub } from './club-context';
import { EditButton, EditDialog } from './edit-dialog';
import { Invitations } from './invitations';
import { InviteDialog } from './invite-dialog';
import { ListSection, Row } from './list-section';
import { RoleField } from './role-field';
import { SaveForm } from './save-form';

const roleFormSchema = z.object({ role: roleSchema });

function RoleForm({ member, onDone }: { member: Member; onDone: () => void }) {
  const t = useTranslations('club.form');
  const { club, actions } = useClub();
  const { save, ...status } = useClubAction();
  const { register, handleSubmit } = useForm({
    resolver: zodResolver(roleFormSchema),
    defaultValues: { role: member.role },
  });

  const submit = handleSubmit(({ role }) => {
    save(
      () => actions.saveRole(club.id, member.userId, role),
      () => {
        notify.success(t('saved'));
        onDone();
      },
    );
  });

  return (
    <SaveForm onSubmit={submit} {...status}>
      <RoleField {...register('role')} />
    </SaveForm>
  );
}

function RemoveMember({ member }: { member: Member }) {
  const t = useTranslations('club.members');
  const { club, userId, actions } = useClub();
  const router = useRouter();
  const { save, isPending, errorMessage } = useClubAction();
  const isMe = member.userId === userId;

  return (
    <div className="flex flex-col gap-2 border-t pt-4">
      <Button
        variant="danger"
        disabled={isPending}
        onClick={() => {
          save(
            () => actions.removeMember(club.id, member.userId),
            () => {
              notify.success(t('removed'));
              if (isMe) router.push('/account');
            },
          );
        }}
      >
        <UserMinus aria-hidden />
        {t(isMe ? 'leave' : 'remove')}
      </Button>
      <p className="text-xs text-fg-muted">{t('removeHint')}</p>
      <FieldError id="remove-error" message={errorMessage} />
    </div>
  );
}

function MemberRow({ member }: { member: Member }) {
  const t = useTranslations('club');
  const { club, userId } = useClub();
  const { email, role } = member;
  const player = club.players.find((other) => other.userId === member.userId);

  return (
    <Row
      title={player?.displayName ?? email}
      details={player && email}
      badges={
        <>
          {member.userId === userId && <Badge>{t('members.you')}</Badge>}
          <Badge tone={role === 'admin' ? 'accent' : 'neutral'}>{t(`roles.names.${role}`)}</Badge>
        </>
      }
    >
      <EditDialog
        title={player?.displayName ?? email}
        description={t('members.editHint')}
        trigger={<EditButton label={t('members.editOne', { email })} />}
      >
        {(close) => (
          <>
            <RoleForm member={member} onDone={close} />
            <RemoveMember member={member} />
          </>
        )}
      </EditDialog>
    </Row>
  );
}

export function Members() {
  const t = useTranslations('club.members');
  const { members, invitations } = useClub();

  return (
    <div className="flex flex-col gap-4">
      <ListSection title={t('title')} action={<InviteDialog />}>
        <ul>
          {members.map((member) => (
            <MemberRow key={member.userId} member={member} />
          ))}
        </ul>
      </ListSection>
      {invitations.length > 0 && <Invitations />}
    </div>
  );
}
