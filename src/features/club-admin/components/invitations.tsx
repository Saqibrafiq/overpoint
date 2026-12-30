'use client';

import { useLocale, useTranslations } from 'next-intl';
import { formatDate } from '@/shared/lib/format-date';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { notify } from '@/shared/ui/feedback/notify';
import { useClubAction } from '../hooks/use-club-action';
import { useClub } from './club-context';
import { ListSection, Row } from './list-section';

/** Invitations that nobody has accepted yet. */
export function Invitations() {
  const t = useTranslations('club');
  const locale = useLocale();
  const { club, invitations, actions } = useClub();
  const { save, isPending, errorMessage } = useClubAction();

  return (
    <ListSection title={t('invitations.title')}>
      <ul>
        {invitations.map(({ id, email, role, expiresAt, isExpired }) => (
          <Row
            key={id}
            badges={isExpired && <Badge tone="danger">{t('invitations.expired')}</Badge>}
            title={email}
            details={`${t(`roles.names.${role}`)} · ${t('invitations.validUntil', {
              date: formatDate(expiresAt, locale),
            })}`}
          >
            <Button
              variant="ghost"
              size="sm"
              disabled={isPending}
              aria-label={t('invitations.withdrawOne', { email })}
              onClick={() => {
                save(
                  () => actions.revokeInvitation(club.id, id),
                  () => {
                    notify.success(t('invitations.withdrawn'));
                  },
                );
              }}
            >
              {t('invitations.withdraw')}
            </Button>
          </Row>
        ))}
      </ul>
      <FieldError id="withdraw-error" message={errorMessage} />
    </ListSection>
  );
}
