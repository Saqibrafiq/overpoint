import { Suspense } from 'react';
import { FeaturedSection, Hero, ListSkeleton, MatchBrowser } from '@/features/match-browser';

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-10 px-4 py-4 md:gap-14 md:px-6 md:py-10">
      <Hero />
      <FeaturedSection />
      <section id="matches" className="flex scroll-mt-6 flex-col gap-5">
        <Suspense fallback={<ListSkeleton />}>
          <MatchBrowser searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}
