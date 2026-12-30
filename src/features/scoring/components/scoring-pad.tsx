import { cva } from 'class-variance-authority';
import { ArrowLeftRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/shared/ui/button';

const keyStyle = cva(
  'flex h-18 items-center justify-center rounded-md border border-line-strong font-medium focus-ring transition-colors active:opacity-70 disabled:opacity-40',
  {
    variants: {
      look: {
        run: 'bg-subtle font-mono text-mono-lg font-semibold hover:bg-hover',
        four: 'border-fg-accent bg-accent-subtle font-mono text-mono-lg font-semibold text-fg-accent',
        six: 'border-primary bg-primary font-mono text-mono-lg font-semibold text-fg-on-primary',
        extras: 'bg-surface hover:bg-hover',
        wicket: 'border-fg-danger bg-danger-subtle text-fg-danger',
      },
    },
  },
);

const runs = [
  { value: 0, look: 'run' },
  { value: 1, look: 'run' },
  { value: 2, look: 'run' },
  { value: 3, look: 'run' },
  { value: 4, look: 'four' },
  { value: 6, look: 'six' },
] as const;

interface ScoringPadProps {
  onRuns: (runs: number) => void;
  onExtras: () => void;
  onWicket: () => void;
  onSwap: () => void;
  /** The last batter has nobody to swap with. */
  canSwap: boolean;
  undoButton: ReactNode;
}

/** One tap for most balls, within reach of the thumb (FR-SC-02, FR-SC-11). */
export function ScoringPad({ onRuns, onExtras, onWicket, onSwap, ...props }: ScoringPadProps) {
  const t = useTranslations('scoring.pad');
  return (
    <div role="group" aria-label={t('label')} className="mt-auto flex flex-col gap-3 pb-4 md:mt-2">
      <div className="grid grid-cols-4 gap-2">
        {runs.map(({ value, look }) => (
          <button
            key={value}
            type="button"
            aria-label={t('runs', { count: value })}
            className={keyStyle({ look })}
            onClick={() => {
              onRuns(value);
            }}
          >
            {value}
          </button>
        ))}
        <button type="button" className={keyStyle({ look: 'extras' })} onClick={onExtras}>
          {t('extras')}
        </button>
        <button type="button" className={keyStyle({ look: 'wicket' })} onClick={onWicket}>
          {t('wicket')}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {props.undoButton}
        <Button
          variant="secondary"
          size="lg"
          className="h-14 px-3"
          disabled={!props.canSwap}
          onClick={onSwap}
        >
          <ArrowLeftRight aria-hidden />
          {t('swap')}
        </Button>
      </div>
    </div>
  );
}
