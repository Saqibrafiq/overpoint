'use client';

import { useTranslations } from 'next-intl';
import { notify } from '@/shared/ui/feedback/notify';
import { SectionBoundary } from '@/shared/ui/feedback/section-boundary';
import { Skeleton } from '@/shared/ui/skeleton';
import { type ScoringParts, useScoring } from '../hooks/use-scoring';
import { useWakeLock } from '../hooks/use-wake-lock';
import type { ScoringMatch } from '../server/read-match';
import { MatchContext, useMatch, useNames } from './match-context';
import { BackLink } from './play';
import { Ready } from './ready';
import { ScoredElsewhere } from './scored-elsewhere';

function Phases({ parts }: { parts: ScoringParts | undefined }) {
  const t = useTranslations('scoring.held');
  const { id, competition } = useMatch();
  const names = useNames();
  const scoring = useScoring(id, parts);
  const { state } = scoring;
  useWakeLock();

  if (state.phase === 'failed') throw state.error;
  if (state.phase === 'loading') {
    return (
      <div aria-busy data-full-screen>
        <Skeleton className="h-96 rounded-lg" />
      </div>
    );
  }
  if (state.phase === 'ready') return <Ready scoring={scoring} match={state.match} />;
  return (
    <ScoredElsewhere
      title={names.title}
      subtitle={competition ?? undefined}
      back={<BackLink />}
      match={state.match}
      savedAt={state.savedAt}
      unsent={state.unsent}
      onTakeOver={async () => {
        const setAside = await scoring.takeOver();
        if (setAside > 0) notify.info(t('setAside', { count: setAside }));
      }}
    />
  );
}

interface ScoringProps {
  match: ScoringMatch;
  /** Only for stories and tests. */
  parts?: ScoringParts;
}

export function Scoring({ match, parts }: ScoringProps) {
  return (
    <MatchContext value={match}>
      <SectionBoundary feature="scoring">
        <Phases parts={parts} />
      </SectionBoundary>
    </MatchContext>
  );
}
