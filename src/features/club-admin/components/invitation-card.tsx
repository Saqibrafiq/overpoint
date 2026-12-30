'use client';

import { MailOpen } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Link, useRouter } from '@/shared/i18n/navigation';
import type { ActionResult } from '@/shared/lib/action-result';
import { useAction } from '@/shared/lib/use-action';
import { Button } from '@/shared/ui/button';
import { FieldError } from '@/shared/ui/feedback/field-error';
import { StepCard } from '@/shared/ui/step-card';
import type { Role } from '@/shared/lib/schemas';

interface InvitationCardProps {
  offer: { clubName: string; role: Role; isForMe: boolean; isSignedIn: boolean };
  /** Joins the club and returns its id. */
  accept: () => Promise<ActionResult<string>>;
  /** This page, to come back to after signing in. */
  returnPath: string;
}

function JoinButton({ accept }: Pick<InvitationCardProps, 'accept'>) {
  const t = useTranslations('club.invitation');
  const errors = useTranslations('errors.messages');
  const router = useRouter();
  const { run, isPending, error } = useAction();

  return (
    <div className="flex flex-col gap-4">
      <Button
        size="lg"
        disabled={isPending}
        onClick={() => {
          run(accept, (clubId) => {
            router.replace(`/club/${clubId}`);
          });
        }}
      >
        {t('join')}
      </Button>
      <FieldError id="join-error" message={error && errors(error.messageKey)} />
    </div>
  );
}

export function InvitationCard({ offer, accept, returnPath }: InvitationCardProps) {
  const t = useTranslations('club');
  const { clubName, isForMe, isSignedIn } = offer;

  return (
    <StepCard
      icon={<MailOpen aria-hidden />}
      title={t('invitation.title', { club: clubName })}
      description={t(`roles.offers.${offer.role}`)}
    >
      {isForMe ? (
        <JoinButton accept={accept} />
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-sm text-fg-muted">
            {t(isSignedIn ? 'invitation.otherAddress' : 'invitation.signInHint')}
          </p>
          <Button size="lg" asChild>
            <Link href={{ pathname: '/sign-in', query: { next: returnPath } }}>
              {t(isSignedIn ? 'invitation.switch' : 'invitation.signIn')}
            </Link>
          </Button>
        </div>
      )}
    </StepCard>
  );
}

/** For links that expired, were withdrawn or used, or never existed. */
export function InvitationOver() {
  const t = useTranslations('club.invitation.over');
  return (
    <StepCard icon={<MailOpen aria-hidden />} title={t('title')} description={t('description')}>
      <Button size="lg" variant="secondary" asChild>
        <Link href="/account">{t('action')}</Link>
      </Button>
    </StepCard>
  );
}
