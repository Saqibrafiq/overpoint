'use client';

import { Info, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { countsInOver, totalRuns } from '@/domain/delivery/delivery';
import type { MatchState } from '@/domain/events/state';
import type { InningsState } from '@/domain/innings/state';
import { Button } from '@/shared/ui/button';
import { DialogContent, DialogTitle } from '@/shared/ui/dialog';
import { type BallKind, createBall, creaseOf, type Crease, type RunSource } from '../domain/balls';
import { type EventDraft, preview } from '../domain/match-view';
import { Choices, toRunOptions } from './choices';
import { useNames } from './match-context';

type ExtraKind = Exclude<BallKind, 'normal'>;

const kinds: readonly ExtraKind[] = ['wide', 'noBall', 'bye', 'legBye'];
const sources: readonly RunSource[] = ['bat', 'byes', 'legByes'];
const runChoices: Record<ExtraKind, readonly number[]> = {
  wide: [0, 1, 2, 3, 4],
  noBall: [0, 1, 2, 3, 4, 6],
  bye: [1, 2, 3, 4],
  legBye: [1, 2, 3, 4],
};

interface ExtrasSheetProps {
  match: MatchState;
  crease: Crease;
  onSave: (draft: EventDraft) => void;
}

/** Wides, no-balls, byes and leg byes, in two or three taps (FR-SC-03). */
export function ExtrasSheet({ match, crease, onSave }: ExtrasSheetProps) {
  const t = useTranslations('scoring.extras');
  const [kind, setKind] = useState<ExtraKind>('wide');
  const [runs, setRuns] = useState(0);
  const [source, setSource] = useState<RunSource>('bat');

  const delivery = createBall(crease, { kind, runs, source }, match.rules);
  const draft: EventDraft = { type: 'delivery_recorded', payload: { delivery } };
  const total = totalRuns(delivery);
  const isOffTheBat = kind === 'noBall' && delivery.batterRuns > 0;

  function changeKind(next: ExtraKind) {
    setKind(next);
    setRuns(next === 'bye' || next === 'legBye' ? 1 : 0);
  }

  return (
    <DialogContent
      aria-describedby={undefined}
      className="inset-x-0 top-auto bottom-0 max-w-none translate-y-0 rounded-b-none md:inset-x-4 md:top-1/2 md:bottom-auto md:max-w-lg md:-translate-y-1/2 md:rounded-b-lg"
    >
      <DialogTitle>{t('title')}</DialogTitle>
      <Choices
        title={t('kind')}
        hidesTitle
        name="extra"
        columns={4}
        options={kinds.map((value) => ({ value, label: t(`kinds.${value}`) }))}
        value={kind}
        onChange={changeKind}
      />
      <Choices
        title={t(kind === 'noBall' ? 'runsOnBall' : kind === 'wide' ? 'runsAsWell' : 'runsRun')}
        name="runs"
        columns={kind === 'wide' ? 5 : kind === 'noBall' ? 3 : 4}
        options={toRunOptions(runChoices[kind])}
        value={runs}
        onChange={setRuns}
      />
      {kind === 'noBall' && runs > 0 && (
        <Choices
          title={t('source')}
          name="source"
          columns={3}
          options={sources.map((value) => ({ value, label: t(`sources.${value}`) }))}
          value={source}
          onChange={setSource}
        />
      )}
      <WhatHappens match={match} draft={draft} kind={kind} />
      <Button
        size="lg"
        onClick={() => {
          onSave(draft);
        }}
      >
        {t(isOffTheBat ? 'addRuns' : 'addExtras', { count: total })}
      </Button>
    </DialogContent>
  );
}

interface WhatHappensProps {
  match: MatchState;
  draft: EventDraft<'delivery_recorded'>;
  kind: ExtraKind;
}

/** Who faces the next ball. Nobody if this one ends the innings. */
function nextFacing(innings: InningsState | undefined, bowler: string) {
  if (!innings || innings.end) return null;
  return creaseOf(innings, bowler).batter || null;
}

/** Says in words what will be saved, so mistakes are seen before they are made. */
function WhatHappens({ match, draft, kind }: WhatHappensProps) {
  const t = useTranslations('scoring.extras.summary');
  const names = useNames();
  const { delivery } = draft.payload;
  const { rules } = match;
  const next = preview(match, draft);
  const innings = next.ok ? next.value.innings.at(-1)?.state : undefined;

  const facing = nextFacing(innings, delivery.bowler);
  const total = totalRuns(delivery);
  const penalty = { wide: rules.wideRuns, noBall: rules.noBallRuns, bye: 0, legBye: 0 }[kind];
  const counts = { penalty, runs: total - penalty };
  const sentences = [
    counts.runs > 0 ? t(`${kind}WithRuns`, counts) : t(kind, counts),
    !countsInOver(delivery, rules) && t('again'),
    innings?.isFreeHit && t('freeHit'),
    facing && t('faces', { name: names.player(facing) }),
  ].filter(Boolean);
  const Icon = innings?.isFreeHit ? Zap : Info;

  return (
    <div role="status" className="flex items-center gap-3 rounded-sm bg-subtle p-3 text-sm">
      <Icon aria-hidden className="size-5 shrink-0 text-fg-muted" />
      <p className="text-fg-muted">{sentences.join(' ')}</p>
    </div>
  );
}
