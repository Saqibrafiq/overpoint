'use client';

import { X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { isPossibleOnNoBall } from '@/domain/delivery/delivery';
import type { ScoredBall } from '@/domain/events/events';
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
  wicketOf,
  wicketQuestions,
} from '../domain/balls';
import { type EventDraft, opponentOf, oversText } from '../domain/match-view';
import { planWicket, type WicketPlan } from '../domain/wicket-plan';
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

interface WicketProps {
  match: MatchState;
  crease: Crease;
  onSave: (draft: EventDraft<'delivery_recorded'>, options: { isSwapped: boolean }) => void;
}

interface WicketQuestionsProps extends WicketProps {
  /** The ball as it was saved, when it is corrected. */
  saved?: ScoredBall;
  children: (wicket: {
    questions: ReactNode;
    /** The score with this wicket, once it is clear. */
    score: string | null;
    /** Null while an answer is missing. */
    save: (() => void) | null;
  }) => ReactNode;
}

const noAnswers = { how: null, kind: 'normal', runs: 0, fielder: null, facing: null } as const;

/** What the answers lead to, and whether all of them are there. */
function planAnswers({ match, crease }: Pick<WicketProps, 'match' | 'crease'>, answers: Answers) {
  const { how } = answers;
  if (!how) return { plan: null, isReady: false };
  const isMissingFielder = wicketQuestions[how].fielder === 'needed' && !answers.fielder;
  // Until the fielder is known, a stand-in shows what the wicket leads to.
  const fielder = isMissingFielder ? substitute : answers.fielder;
  return {
    plan: planWicket(match, crease, { ...answers, how, fielder }),
    isReady: !isMissingFielder,
  };
}

/** Every question about a wicket, and what the answers lead to. */
export function WicketQuestions({ match, crease, onSave, ...props }: WicketQuestionsProps) {
  const { saved, children } = props;
  const [answers, setAnswers] = useState<Answers>({
    ...noAnswers,
    playerOut: crease.batter,
    ...(saved && wicketOf(saved.delivery, match.rules)),
    incoming: saved?.incomingBatter ?? null,
  });
  const change = (next: Partial<Answers>) => {
    setAnswers((current) => ({ ...current, ...next }));
  };
  const { plan, isReady } = planAnswers({ match, crease }, answers);
  const innings = match.innings.at(-1);
  if (!innings) return null;

  const { facing } = answers;
  const save = (ready: WicketPlan) => () => {
    const isSwapped = facing !== null && facing !== ready.pair[0];
    onSave({ type: 'delivery_recorded', payload: ready.ball }, { isSwapped });
  };

  return children({
    score: plan && `${String(plan.score.runs)}/${String(plan.score.wickets)}`,
    save: plan && isReady ? save(plan) : null,
    questions: (
      <>
        <HowOut answers={answers} change={change} isFreeHit={innings.state.isFreeHit} />
        <BallQuestions answers={answers} change={change} crease={crease} />
        <People
          answers={answers}
          change={change}
          fielders={match.lineups[opponentOf(innings.batting)]}
          plan={plan}
          // The balls after a corrected one already say who faced them.
          asksWhoFaces={!saved}
        />
      </>
    ),
  });
}

/** Everything about a wicket on one screen (FR-SC-04). It asks only what this kind needs. */
export function WicketScreen({ onClose, ...props }: WicketProps & { onClose: () => void }) {
  const t = useTranslations('scoring.wicket');
  const names = useNames();
  const { match, crease } = props;
  const state = match.innings.at(-1)?.state;
  return (
    <WicketQuestions {...props}>
      {({ questions, score, save }) => (
        <ScreenFrame
          title={t('title')}
          subtitle={t('subtitle', {
            overs: state ? oversText(state) : '',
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
            <Button size="lg" disabled={!save} onClick={save ?? undefined}>
              {score ? t('save', { score }) : t('saveEmpty')}
            </Button>
          }
        >
          {questions}
        </ScreenFrame>
      )}
    </WicketQuestions>
  );
}
