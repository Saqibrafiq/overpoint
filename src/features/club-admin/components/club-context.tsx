'use client';

import { createContext, use } from 'react';
import type * as serverActions from '../server/actions';
import type { ClubData } from '../server/read-club';

/** Passed in as props, so that stories and tests can use their own. */
type ClubActions = Omit<typeof serverActions, 'acceptInvitation'>;

export interface ClubContextValue extends ClubData {
  actions: ClubActions;
}

export const ClubContext = createContext<ClubContextValue | null>(null);

export function useClub() {
  const club = use(ClubContext);
  if (!club) throw new Error('useClub needs a ClubContext');
  return club;
}
