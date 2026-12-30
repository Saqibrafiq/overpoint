import { useFormatter } from 'next-intl';

/** Rates have two decimals, strike rates none. */
export function useRate() {
  const format = useFormatter();
  return (rate: number | null, digits = 2) =>
    rate === null
      ? '–'
      : format.number(rate, { minimumFractionDigits: digits, maximumFractionDigits: digits });
}
