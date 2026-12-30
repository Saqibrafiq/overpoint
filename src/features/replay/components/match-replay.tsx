import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import type { MatchFile } from '@/shared/match-data/schema';
import { SectionBoundary } from '@/shared/ui/feedback/section-boundary';
import { MatchHeading } from './match-heading';
import { Replay } from './replay';
import { ReplaySkeleton } from './replay-skeleton';

/** The replay with its loading and error states. The ball is in the URL, known in the browser. */
export function MatchReplay({ match }: { match: MatchFile }) {
  const t = useTranslations('replay.failed');
  return (
    <SectionBoundary feature="replay" title={t('title')} description={t('description')}>
      <Suspense
        fallback={
          <>
            <MatchHeading match={match} />
            <ReplaySkeleton />
          </>
        }
      >
        <Replay match={match} />
      </Suspense>
    </SectionBoundary>
  );
}
