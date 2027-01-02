import { getLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { requireSignIn } from '@/features/auth';
import { redirect } from '@/shared/i18n/navigation';
import { toAppError } from '@/shared/lib/errors';
import { idSchema } from '@/shared/lib/schemas';
import { clubClient } from '@/shared/lib/supabase/club-access';
import { readMatchToScore } from '../server/read-match';
import { Scoring } from './scoring';

interface ScoringPanelProps {
  params: Promise<{ id: string; match: string }>;
}

/** Outsiders get the same answer as for a wrong address. */
async function open(clubId: string, matchId: string) {
  try {
    return await readMatchToScore(await clubClient(clubId, 'scorer'), matchId);
  } catch (error) {
    if (toAppError(error).kind === 'forbidden') return null;
    throw error;
  }
}

/** A match can be scored once it has a toss and at least two players on both sides. */
export async function ScoringPanel({ params }: ScoringPanelProps) {
  const { id, match: matchId } = await params;
  if (![id, matchId].every((value) => idSchema.safeParse(value).success)) notFound();
  const setup = `/club/${id}/matches/${matchId}`;
  await requireSignIn(`${setup}/score`);
  const match = await open(id, matchId);
  if (!match) notFound();

  const { toss, lineups } = match;
  if (!toss || lineups.home.length < 2 || lineups.away.length < 2) {
    return redirect({ href: setup, locale: await getLocale() });
  }
  return <Scoring match={{ ...match, toss }} />;
}
