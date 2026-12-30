import { useFormatter, useTranslations } from 'next-intl';
import {
  type Delivery,
  type Dismissal,
  type ExtraKind,
  extraRuns,
  isBoundary,
} from '@/domain/delivery/delivery';
import type { ReplayInnings } from '../domain/replay';

const extraKinds: readonly ExtraKind[] = ['wides', 'noBalls', 'byes', 'legByes', 'penalty'];

type HowOut = Pick<Dismissal, 'kind' | 'fielders'> & { bowler: string | null };

/** Turns balls and dismissals into words, in the visitor's language. */
export function useCricketText() {
  const t = useTranslations('cricket');

  const howOut = ({ kind, fielders, bowler }: HowOut) => {
    if (kind === 'run out' && fielders.length === 0) return t('runOutByUnknown');
    const fielder = fielders.join('/') || t('substitute');
    return t(`dismissals.${kind}`, { bowler: bowler ?? '', fielder });
  };

  const runs = (delivery: Delivery) => {
    if (isBoundary(delivery, 4)) return t('ball.four');
    if (isBoundary(delivery, 6)) return t('ball.six');
    return delivery.batterRuns > 0 && t('ball.runs', { count: delivery.batterRuns });
  };

  const outcome = (delivery: Delivery) => {
    const parts = [
      ...delivery.dismissals.map(({ playerOut, ...dismissal }) => {
        const how = howOut({ ...dismissal, bowler: delivery.bowler });
        return t('ball.dismissal', { player: playerOut, how });
      }),
      runs(delivery),
      ...extraKinds.map((kind) => {
        const count = extraRuns(delivery, kind);
        return count > 0 && t(`ball.${kind}`, { count });
      }),
    ].filter((part) => part !== false);
    return parts.join(', ') || t('ball.none');
  };

  const describe = (delivery: Delivery) => {
    const { bowler, batter } = delivery;
    return t('ball.description', { bowler, batter, outcome: outcome(delivery) });
  };

  return { howOut, outcome, describe };
}

/** Names of innings: "2nd innings", or "Super over" with a number from the second one on. */
export function useInningsName() {
  const t = useTranslations('replay.innings');
  return ({ index, superOver }: Pick<ReplayInnings, 'index' | 'superOver'>, isShort = false) =>
    superOver > 0
      ? t(isShort ? 'superOverShort' : 'superOver', { number: superOver })
      : t(isShort ? 'short' : 'name', { number: index + 1 });
}

/** Rates have two decimals, strike rates none. */
export function useRate() {
  const format = useFormatter();
  return (rate: number | null, digits = 2) =>
    rate === null
      ? '–'
      : format.number(rate, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
