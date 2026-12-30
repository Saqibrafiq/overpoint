import { getLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { requireSignIn } from '@/features/auth';
import { toAppError } from '@/shared/lib/errors';
import { idSchema } from '@/shared/lib/schemas';
import { invitationTokenSchema } from '../schemas';
import * as actions from '../server/actions';
import { readOffer } from '../server/invitations';
import { readClub, readMyClubs } from '../server/read-club';
import { ClubTabs } from './club-tabs';
import { InvitationCard, InvitationOver } from './invitation-card';
import { MyClubs } from './my-clubs';

const { acceptInvitation, ...clubActions } = actions;

/** Whether a club exists is private, so outsiders get the same answer as for a wrong address. */
export async function ClubPanel({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  await requireSignIn(`/club/${id}`);
  const data = await readClub(id);
  if (!data) notFound();
  return <ClubTabs {...data} actions={clubActions} />;
}

export async function MyClubsPanel() {
  await requireSignIn('/account');
  return <MyClubs clubs={await readMyClubs()} />;
}

async function findOffer(token: string) {
  try {
    return await readOffer(token);
  } catch (error) {
    if (toAppError(error).kind === 'not-found') return null;
    throw error;
  }
}

interface InvitationPanelProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function InvitationPanel({ searchParams }: InvitationPanelProps) {
  const [params, locale] = await Promise.all([searchParams, getLocale(), connection()]);
  const token = invitationTokenSchema.safeParse(params.token).data;
  const offer = token && (await findOffer(token));
  if (!token || !offer) return <InvitationOver />;
  return (
    <InvitationCard
      offer={offer}
      accept={acceptInvitation.bind(null, token)}
      returnPath={`/${locale}/invitation?token=${token}`}
    />
  );
}
