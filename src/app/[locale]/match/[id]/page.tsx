import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { getFeaturedMatches, getMatch, MatchHeader } from '@/features/match-browser';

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
  const t = await getTranslations('matches.detail');
  return { title: `${t('title', { first: teams[0], second: teams[1] })} · Overpoint` };
}

export default async function MatchPage(props: MatchPageProps) {
  const match = await findMatch(props);
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6 md:py-10">
      <MatchHeader match={match} />
    </main>
  );
}
