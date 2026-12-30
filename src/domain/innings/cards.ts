import {
  type Delivery,
  extraRuns,
  isBoundary,
  isBowlerWicket,
  isLegal,
  isWide,
  runsConceded,
  totalRuns,
} from '../delivery/delivery';
import type { BatterCard, BowlerCard, CurrentOver, Partnership } from './state';

/** Updates the player's card, adding a new one at the end the first time. */
function upsert<T extends { player: string }>(
  cards: readonly T[],
  empty: T,
  update: (card: T) => T,
): readonly T[] {
  if (!cards.some(({ player }) => player === empty.player)) return [...cards, update(empty)];
  return cards.map((card) => (card.player === empty.player ? update(card) : card));
}

const newBatter = (player: string): BatterCard => ({
  player,
  runs: 0,
  balls: 0,
  fours: 0,
  sixes: 0,
});

const newBowler = (player: string): BowlerCard => ({
  player,
  legalBalls: 0,
  maidens: 0,
  runs: 0,
  wickets: 0,
  wides: 0,
  noBalls: 0,
});

/** Someone who retired hurt and faces again is not out any more. */
function atCrease(card: BatterCard): BatterCard {
  const { player, runs, balls, fours, sixes } = card;
  return { player, runs, balls, fours, sixes };
}

export function updateBatters(cards: readonly BatterCard[], delivery: Delivery) {
  const { batter, nonStriker, bowler, dismissals } = delivery;
  const withStriker = upsert(cards, newBatter(batter), (card) => ({
    ...atCrease(card),
    runs: card.runs + delivery.batterRuns,
    // A wide can't be hit, so it is not a ball faced. A no-ball is.
    balls: card.balls + (isWide(delivery) ? 0 : 1),
    fours: card.fours + (isBoundary(delivery, 4) ? 1 : 0),
    sixes: card.sixes + (isBoundary(delivery, 6) ? 1 : 0),
  }));
  const withPair = upsert(withStriker, newBatter(nonStriker), atCrease);

  return dismissals.reduce(
    (all, dismissal) =>
      upsert(all, newBatter(dismissal.playerOut), (card) => ({
        ...card,
        dismissal: { ...dismissal, bowler },
      })),
    withPair,
  );
}

export function updateOver(over: CurrentOver, delivery: Delivery): CurrentOver {
  return {
    legalBalls: over.legalBalls + (isLegal(delivery) ? 1 : 0),
    conceded: over.conceded + runsConceded(delivery),
    bowlers: over.bowlers.includes(delivery.bowler)
      ? over.bowlers
      : [...over.bowlers, delivery.bowler],
  };
}

/** A maiden is a complete over by one bowler without a run charged to them. */
export function updateBowlers(
  cards: readonly BowlerCard[],
  delivery: Delivery,
  completedOver: CurrentOver | null,
) {
  const isMaiden = completedOver?.conceded === 0 && completedOver.bowlers.length === 1;

  return upsert(cards, newBowler(delivery.bowler), (card) => ({
    ...card,
    legalBalls: card.legalBalls + (isLegal(delivery) ? 1 : 0),
    maidens: card.maidens + (isMaiden ? 1 : 0),
    runs: card.runs + runsConceded(delivery),
    wickets: card.wickets + delivery.dismissals.filter(isBowlerWicket).length,
    wides: card.wides + extraRuns(delivery, 'wides'),
    noBalls: card.noBalls + extraRuns(delivery, 'noBalls'),
  }));
}

export function updatePartnerships(
  partnerships: readonly Partnership[],
  delivery: Delivery,
): readonly Partnership[] {
  const { batter, nonStriker } = delivery;
  const current = partnerships.at(-1);
  const add = ({ batters, runs, balls }: Partnership): Partnership => ({
    batters,
    runs: runs + totalRuns(delivery),
    balls: balls + (isWide(delivery) ? 0 : 1),
  });

  if (current?.batters.includes(batter) && current.batters.includes(nonStriker)) {
    return [...partnerships.slice(0, -1), add(current)];
  }
  return [...partnerships, add({ batters: [batter, nonStriker], runs: 0, balls: 0 })];
}
