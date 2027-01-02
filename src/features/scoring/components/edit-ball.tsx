'use client';

import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import type { ScoredBall } from '@/domain/events/events';
import type { MatchState } from '@/domain/events/state';
import { Button } from '@/shared/ui/button';
import { ballMark } from '@/shared/ui/cricket/ball-mark';
import { BallMarker } from '@/shared/ui/cricket/ball-marker';
import { SelectField } from '@/shared/ui/select-field';
import { createBall, type Crease, outcomeOf } from '../domain/balls';
import {
  type CorrectionPlan,
  type EarlierBall,
  listChanges,
  planCorrection,
  withCrease,
} from '../domain/correction';
import { type EventDraft, numberBalls, opponentOf } from '../domain/match-view';
import { Choices } from './choices';
import { ExtrasSheet } from './extras-sheet';
import { useBallText, useNames } from './match-context';
import { Sheet } from './sheet';
import { WicketQuestions } from './wicket-screen';

const runs = [0, 1, 2, 3, 4, 6] as const;

type Kind = 'extras' | 'wicket' | number;

function kindOf({ delivery }: ScoredBall, { rules }: MatchState): Kind {
  if (delivery.dismissals.length > 0) return 'wicket';
  const outcome = outcomeOf(delivery, rules);
  return outcome.kind === 'normal' ? outcome.runs : 'extras';
}

interface WhatHappenedProps {
  kind: Kind;
  onPick: (kind: Kind) => void;
}

/** Buttons and not a radio group: extras and wickets open again to change their details. */
function WhatHappened({ kind, onPick }: WhatHappenedProps) {
  const t = useTranslations('scoring');
  const button = (value: Kind, label: string, name?: string) => (
    <Button
      key={value}
      variant={value === kind ? 'primary' : 'secondary'}
      className="h-14 rounded-md px-2"
      aria-pressed={value === kind}
      aria-label={name}
      onClick={() => {
        onPick(value);
      }}
    >
      {label}
    </Button>
  );
  return (
    <div role="group" aria-label={t('edit.what')} className="flex flex-col gap-2">
      <p aria-hidden className="text-sm font-medium">
        {t('edit.what')}
      </p>
      <div className="grid grid-cols-4 gap-2">
        {runs.map((count) => button(count, String(count), t('pad.runs', { count })))}
        {button('extras', t('pad.extras'))}
        {button('wicket', t('pad.wicket'))}
      </div>
    </div>
  );
}

interface WhoProps {
  ball: ScoredBall;
  before: MatchState;
  onChange: (crease: Crease) => void;
}

function Who({ ball, before, onChange }: WhoProps) {
  const t = useTranslations('scoring.edit');
  const names = useNames();
  const { batter, nonStriker, bowler } = ball.delivery;
  const toOption = (value: string) => ({ value, label: names.player(value) });
  const innings = before.innings.at(-1);
  if (!innings) return null;
  return (
    <>
      {nonStriker !== null && (
        <Choices
          title={t('facing')}
          name="facing"
          columns={2}
          options={[batter, nonStriker].toSorted((a, b) => a.localeCompare(b)).map(toOption)}
          value={batter}
          onChange={() => {
            onChange({ batter: nonStriker, nonStriker: batter, bowler });
          }}
        />
      )}
      <SelectField
        label={t('bowler')}
        value={bowler}
        options={before.lineups[opponentOf(innings.batting)].map(toOption)}
        onChange={(event) => {
          onChange({ batter, nonStriker, bowler: event.target.value });
        }}
      />
    </>
  );
}

/** What the correction does to the scores, before it is saved. */
function WhatChanges({ match, plan }: { match: MatchState; plan: CorrectionPlan | null }) {
  const t = useTranslations('scoring.edit');
  const names = useNames();
  const format = useFormatter();
  if (!plan) {
    return (
      <p role="alert" className="rounded-sm bg-danger-subtle p-3 text-sm">
        {t('contradicts')}
      </p>
    );
  }
  const labels = match.innings
    .flatMap(numberBalls)
    .filter(({ eventId }) => plan.swapped.includes(eventId))
    .map(({ label }) => label);
  return (
    <div role="status" className="flex flex-col gap-2 rounded-sm bg-subtle p-3 text-sm">
      <p className="font-medium">{t('changes')}</p>
      <ul className="flex flex-col gap-1">
        {listChanges(match, plan.next).map(({ player, was, is }, index) => (
          <li key={index} className="flex justify-between gap-3">
            <span className="min-w-0 truncate text-fg-muted">
              {player === null ? t('total') : names.player(player)}
            </span>
            <span className="shrink-0 font-mono">{t('from', { was, is })}</span>
          </li>
        ))}
      </ul>
      {labels.length > 0 && (
        <p className="text-fg-muted">{t('swapped', { balls: format.list(labels) })}</p>
      )}
    </div>
  );
}

interface EditBallProps {
  match: MatchState;
  earlier: EarlierBall;
  onSave: (draft: EventDraft) => void;
}

/** One ball, with what was saved and what really happened (FR-SC-08). */
export function EditBall({ match, earlier, onSave }: EditBallProps) {
  const t = useTranslations('scoring.edit');
  const names = useNames();
  const describe = useBallText();
  const { event, before } = earlier;
  const saved = event.payload;
  const [ball, setBall] = useState(saved);
  const [open, setOpen] = useState<'extras' | 'wicket' | null>(null);
  const crease: Crease = {
    batter: ball.delivery.batter,
    nonStriker: ball.delivery.nonStriker,
    bowler: ball.delivery.bowler,
  };
  const use = (draft: EventDraft<'delivery_recorded'>) => {
    setOpen(null);
    setBall(draft.payload);
  };

  const details = { match: before, crease, onSave: use };
  if (open === 'extras') return <ExtrasSheet {...details} saved={ball.delivery} />;
  if (open === 'wicket') {
    return (
      <Sheet title={t('wicket')}>
        <WicketQuestions {...details} saved={ball}>
          {({ questions, save }) => (
            <>
              {questions}
              <Button size="lg" disabled={!save} onClick={save ?? undefined}>
                {t('use')}
              </Button>
            </>
          )}
        </WicketQuestions>
      </Sheet>
    );
  }

  const isChanged = ball !== saved;
  const plan = isChanged ? planCorrection(match, earlier, ball) : null;
  const label = match.innings
    .flatMap(numberBalls)
    .find(({ eventId }) => eventId === event.id)?.label;
  const players = {
    bowler: names.player(saved.delivery.bowler),
    batter: names.player(saved.delivery.batter),
  };
  return (
    <Sheet title={t('title', { ball: label ?? '', ...players })}>
      <p className="flex items-center gap-3 text-fg-muted">
        <BallMarker mark={ballMark(saved.delivery)} />
        {t('saved', { outcome: describe(saved.delivery) })}
      </p>
      <WhatHappened
        kind={kindOf(ball, before)}
        onPick={(kind) => {
          if (typeof kind === 'string') setOpen(kind);
          else
            setBall({ delivery: createBall(crease, { kind: 'normal', runs: kind }, before.rules) });
        }}
      />
      <Who
        ball={ball}
        before={before}
        onChange={(next) => {
          setBall(withCrease(ball, next));
        }}
      />
      {isChanged && <WhatChanges match={match} plan={plan} />}
      <Button
        size="lg"
        disabled={!plan}
        onClick={() => {
          if (plan) onSave(plan.draft);
        }}
      >
        {t('save')}
      </Button>
    </Sheet>
  );
}
