'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { isPossibleOnNoBall } from '@/domain/delivery/delivery';
import type { MatchState } from '@/domain/events/state';
import { Button } from '@/shared/ui/button';
import { SelectField } from '@/shared/ui/select-field';
import {
  type BallKind,
  type Crease,
  mainDismissals,
  otherDismissals,
  substitute,
  type WicketKind,
  wicketQuestions,
} from '../domain/balls';
import { type EventDraft, opponentOf, oversText } from '../domain/match-view';
import { planWicket } from '../domain/wicket-plan';
import { Choices, toRunOptions } from './choices';
import { useNames } from './match-context';
import { ScreenFrame } from './screen-frame';
import { type Answers, People, type QuestionProps } from './wicket-people';

const isOther = (how: WicketKind | null) => otherDismissals.some((other) => other === how);

function HowOut({ answers, change, isFreeHit }: QuestionProps & { isFreeHit: boolean }) {
  const t = useTranslations('scoring.wicket');
  const isPossible = (kind: WicketKind) =>
    !isFreeHit || isPossibleOnNoBall({ kind, playerOut: '', fielders: [] });
  const option = (value: WicketKind) => ({
    value,
    label: t(`kinds.${value}`),
    isDisabled: !isPossible(value),
  });
  const pick = (how: WicketKind) => {
    change({ how, kind: 'normal' });
  };
  const { how } = answers;

  return (
    <>
      <Choices<WicketKind | 'other'>
        title={t('how')}
        name="how"
        columns={3}
        options={[...mainDismissals.map(option), { value: 'other', label: t('other') }]}
        value={isOther(how) ? 'other' : how}
        onChange={(value) => {
          pick(value === 'other' ? (isFreeHit ? 'obstructing the field' : 'hit wicket') : value);
        }}
      />
      {isOther(how) && (
        <Choices
          title={t('which')}
          name="other"
          columns={3}
          options={otherDismissals.map(option)}
          value={how}
          onChange={pick}
        />
      )}
      {isFreeHit && <p className="text-sm text-fg-muted">{t('freeHit')}</p>}
    </>
  );
}

/** Questions about the ball itself. Most wickets need none of them. */
function BallQuestions({ answers, change, crease }: QuestionProps & { crease: Crease }) {
  const t = useTranslations('scoring.wicket');
  const names = useNames();
  if (!answers.how) return null;
  const { hasRuns, ballKinds } = wicketQuestions[answers.how];
  const pair = [crease.batter, crease.nonStriker].filter((id) => id !== null);

  return (
    <>
      {hasRuns && pair.length > 1 && (
        <Choices
          title={t('who')}
          name="who"
          columns={2}
          options={pair.map((value) => ({ value, label: names.player(value) }))}
          value={answers.playerOut}
          onChange={(playerOut) => {
            change({ playerOut, facing: null });
          }}
        />
      )}
      {hasRuns && (
        <Choices
          title={t('runs')}
          name="runs"
          columns={4}
          options={toRunOptions([0, 1, 2, 3])}
          value={answers.runs}
          onChange={(runs) => {
            change({ runs, facing: null });
          }}
        />
      )}
      {ballKinds.length > 1 && (
        <SelectField
          label={t('ball')}
          value={answers.kind}
          options={ballKinds.map((value) => ({ value, label: t(`ballKinds.${value}`) }))}
          onChange={(event) => {
            change({ kind: event.target.value as BallKind });
          }}
        />
      )}
    </>
  );
}

interface WicketScreenProps {
  match: MatchState;
  crease: Crease;
  onSave: (draft: EventDraft, options: { isSwapped: boolean }) => void;
  onClose: () => void;
}

/** Everything about a wicket on one screen (FR-SC-04). It asks only what this kind needs. */
export function WicketScreen({ match, crease, onSave, onClose }: WicketScreenProps) {
  const t = useTranslations('scoring.wicket');
  const names = useNames();
  const [answers, setAnswers] = useState<Answers>({
    how: null,
    kind: 'normal',
    runs: 0,
    playerOut: crease.batter,
    fielder: null,
    incoming: null,
    facing: null,
  });
  const change = (next: Partial<Answers>) => {
    setAnswers((current) => ({ ...current, ...next }));
  };

  const innings = match.innings.at(-1);
  const { how, facing } = answers;
  const isMissingFielder =
    how !== null && wicketQuestions[how].fielder === 'needed' && !answers.fielder;
  // Until the fielder is known, a stand-in shows what the wicket leads to.
  const fielder = isMissingFielder ? substitute : answers.fielder;
  const plan = how && planWicket(match, crease, { ...answers, how, fielder });
  if (!innings) return null;

  return (
    <ScreenFrame
      title={t('title')}
      subtitle={t('subtitle', {
        overs: oversText(innings.state),
        bowler: names.player(crease.bowler),
        batter: names.player(crease.batter),
      })}
      back={
        <Button
          variant="ghost"
          size="icon-lg"
          className="-ml-3"
          aria-label={t('cancel')}
          onClick={onClose}
        >
          <X aria-hidden />
        </Button>
      }
      footer={
        <Button
          size="lg"
          disabled={!plan || isMissingFielder}
          onClick={() => {
            if (!plan) return;
            const isSwapped = facing !== null && facing !== plan.pair[0];
            onSave({ type: 'delivery_recorded', payload: plan.ball }, { isSwapped });
          }}
        >
          {plan
            ? t('save', { score: `${String(plan.score.runs)}/${String(plan.score.wickets)}` })
            : t('saveEmpty')}
        </Button>
      }
    >
      <HowOut answers={answers} change={change} isFreeHit={innings.state.isFreeHit} />
      <BallQuestions answers={answers} change={change} crease={crease} />
      <People
        answers={answers}
        change={change}
        fielders={match.lineups[opponentOf(innings.batting)]}
        plan={plan}
      />
    </ScreenFrame>
  );
}
