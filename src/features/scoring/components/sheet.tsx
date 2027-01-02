import type { ReactNode } from 'react';
import type { MatchState } from '@/domain/events/state';
import { DialogContent, DialogTitle } from '@/shared/ui/dialog';
import type { EventDraft } from '../domain/match-view';

export interface SheetProps {
  match: MatchState;
  onSave: (draft: EventDraft) => void;
}

/** Comes up from the bottom on phones, and opens in the middle everywhere else. */
export function Sheet({ title, children }: { title: string; children: ReactNode }) {
  return (
    <DialogContent
      aria-describedby={undefined}
      className="inset-x-0 top-auto bottom-0 max-w-none translate-y-0 rounded-b-none md:inset-x-4 md:top-1/2 md:bottom-auto md:max-w-lg md:-translate-y-1/2 md:rounded-b-lg"
    >
      <DialogTitle>{title}</DialogTitle>
      {children}
    </DialogContent>
  );
}
