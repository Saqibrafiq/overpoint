'use client';

import { createContext, use } from 'react';
import type { Draft } from '../domain/draft';
import type { Step } from '../domain/steps';
import type { saveMatch, saveToss } from '../server/actions';
import type { MatchSummary } from '../server/read-matches';
import type { SetupClub } from '../server/read-setup';

export interface SetupContextValue {
  club: SetupClub;
  /** Null until the first step is saved. */
  matchId: string | null;
  /** The club's other matches, to copy one and for suggestions. */
  matches: readonly MatchSummary[];
  /** Passed in as props, so that stories and tests can use their own. */
  actions: { saveMatch: typeof saveMatch; saveToss: typeof saveToss };
}

/** What a step gets: the match so far, and a way to change and to save it. */
export interface StepProps {
  draft: Draft;
  change: (change: Partial<Draft>) => void;
  /** Saves the match and moves on. */
  save: (next: Step, change?: Partial<Draft>) => void;
  isPending: boolean;
  errorMessage: string | undefined;
  goTo: (step: Step) => void;
}

export const SetupContext = createContext<SetupContextValue | null>(null);

export function useSetup() {
  const setup = use(SetupContext);
  if (!setup) throw new Error('useSetup needs a SetupContext');
  return setup;
}
