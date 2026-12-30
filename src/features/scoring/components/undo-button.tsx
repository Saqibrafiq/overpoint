import { Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { Button } from '@/shared/ui/button';
import { ballMark } from '@/shared/ui/cricket/ball-mark';
import type { Scoring } from '../hooks/use-scoring';

type UndoButtonProps = Pick<Scoring, 'lastPlay' | 'undo'> & ComponentProps<typeof Button>;

/** Takes back the last ball, or whatever came last, and says what that is (FR-SC-07). */
export function UndoButton({ lastPlay, undo, ...props }: UndoButtonProps) {
  const t = useTranslations('scoring.undo');
  const label = () => {
    if (lastPlay?.type === 'innings_started') return t('start');
    if (lastPlay?.type !== 'delivery_recorded') return t('last');
    const { delivery } = lastPlay.payload;
    const { kind } = ballMark(delivery);
    if (kind === 'wicket' || kind === 'extra' || kind === 'dot') return t(kind);
    return t('runs', { count: delivery.batterRuns });
  };

  return (
    <Button
      variant="secondary"
      size="lg"
      disabled={!lastPlay}
      onClick={() => void undo()}
      {...props}
    >
      <Undo2 aria-hidden />
      <span className="truncate">{label()}</span>
    </Button>
  );
}
