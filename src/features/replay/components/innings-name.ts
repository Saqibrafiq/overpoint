import { useTranslations } from 'next-intl';
import type { ReplayInnings } from '../domain/replay';

/** Names of innings: "2nd innings", or "Super over" with a number from the second one on. */
export function useInningsName() {
  const t = useTranslations('replay.innings');
  return ({ index, superOver }: Pick<ReplayInnings, 'index' | 'superOver'>, isShort = false) =>
    superOver > 0
      ? t(isShort ? 'superOverShort' : 'superOver', { number: superOver })
      : t(isShort ? 'short' : 'name', { number: index + 1 });
}
