import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { getFeaturedMatches, getMatch } from '@/features/match-browser';
import { loadMatch, MatchReplay } from '@/features/replay';

/** Finishes the page before answering, so that an unknown match gets the status 404. */
export const ensureStatic = 'navigation';

interface MatchPageProps {
  params: Promise<{ id: string }>;
}

/** Builds the featured matches ahead of time. Others are built on their first visit. */
export async function generateStaticParams() {
  const featured = await getFeaturedMatches();
  return featured.map(({ match }) => ({ id: match.id }));
}

async function findMatch({ params }: MatchPageProps) {
  const { id } = await params;
  const match = /^\w{1,12}$/.test(id) ? await getMatch(id) : null;
  return match ?? notFound();
}

export async function generateMetadata(props: MatchPageProps): Promise<Metadata> {
  const { teams } = await findMatch(props);
  const t = await getTranslations('cricket');
  return { title: `${t('title', { first: teams[0], second: teams[1] })} · Overpoint` };
}

export default async function MatchPage(props: MatchPageProps) {
  const { id } = await findMatch(props);
  const match = await loadMatch(id);
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 px-4 pt-6 md:gap-6 md:px-6 md:pt-10 lg:pb-16">
      <MatchReplay match={match} />
    </main>
  );
}
