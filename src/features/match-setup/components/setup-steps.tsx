'use client';

import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
import type { Toss } from '@/domain/events/events';
import { useRouter } from '@/shared/i18n/navigation';
import { useSave } from '@/shared/lib/use-save';
import { type Draft, toMatch } from '../domain/draft';
import { type Step, steps } from '../domain/steps';
import { DetailsStep } from './details-step';
import { PlayersStep } from './players-step';
import { RulesStep } from './rules-step';
import { SetupContext, type SetupContextValue, type StepProps } from './setup-context';
import { SetupFrame } from './setup-frame';
import { TossStep } from './toss-step';

interface SetupStepsProps extends SetupContextValue {
  initialDraft: Draft;
  toss: Toss | null;
}

/**
 * Setting up a match (FR-MS). Every step saves the whole match, so people can stop in between and
 * go on later, also on another device.
 */
export function SetupSteps({ initialDraft, toss, ...setup }: SetupStepsProps) {
  const { club, matchId, actions } = setup;
  const router = useRouter();
  const { save: run, ...status } = useSave({ reloads: false });
  const [draft, setDraft] = useState(initialDraft);
  // A match that already has its players was opened for the toss.
  const [firstStep] = useState<Step>(() => {
    if (!matchId) return 'details';
    return initialDraft.home.length < initialDraft.rules.playersPerSide ? 'players' : 'toss';
  });
  const [stepInUrl, setStep] = useQueryState(
    'step',
    parseAsStringLiteral(steps)
      .withDefault(firstStep)
      .withOptions({ history: 'push', clearOnDefault: false }),
  );
  const step = matchId ? stepInUrl : 'details';

  const change = (changes: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...changes }));
  };
  const goTo = (next: Step) => void setStep(next);
  const save: StepProps['save'] = (next, changes = {}) => {
    change(changes);
    run(
      () => actions.saveMatch(club.id, matchId, toMatch({ ...draft, ...changes })),
      (id) => {
        if (matchId) goTo(next);
        else router.replace(`/club/${club.id}/matches/${id}?step=${next}`);
      },
    );
  };
  const props: StepProps = { draft, change, save, goTo, ...status };

  return (
    <SetupContext value={setup}>
      <SetupFrame step={step} goTo={goTo} opponentName={matchId ? draft.details.opponentName : ''}>
        {step === 'details' && <DetailsStep {...props} />}
        {step === 'rules' && <RulesStep {...props} />}
        {(step === 'players' || step === 'opponents') && <PlayersStep {...props} step={step} />}
        {step === 'toss' && <TossStep {...props} toss={toss} />}
      </SetupFrame>
    </SetupContext>
  );
}
