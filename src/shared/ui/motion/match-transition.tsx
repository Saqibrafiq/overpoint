import { type ReactNode, ViewTransition } from 'react';

const fromCard = 'match-card';

/** For links whose card should turn into the scoreboard of the match page. */
export const matchTransitionTypes = [fromCard];

/**
 * Two of these with the same match turn into each other when the page changes, but only after a
 * click on a card. Opening a match from a dialog must not animate the card behind it: Safari's
 * engine crashes if that starts while the dialog fades out.
 *
 * Not for lists that filter or grow: React would animate the page with every change of the list,
 * and clicks during an animation are lost.
 */
export function MatchTransition({ id, children }: { id: string; children: ReactNode }) {
  return (
    <ViewTransition
      name={`match-${id}`}
      share={{ [fromCard]: 'morph', default: 'none' }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
