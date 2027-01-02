import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Side } from '@/domain/events/events';
import { Button } from '@/shared/ui/button';
import { oversText } from '../domain/match-view';
import { Choices } from './choices';
import { useNames } from './match-context';
import { sides } from './match-sheets';
import { Sheet, type SheetProps } from './sheet';

type Reason = 'all-out' | 'ended-early';

/** For innings that stop before their natural end (FR-SC-09). */
export function EndInningsSheet({ match, onSave }: SheetProps) {
  const t = useTranslations('scoring.endInnings');
  const names = useNames();
  const innings = match.innings.at(-1);
  // A chase that stops early has no result by itself. That is the end of the match.
  const reasons: readonly Reason[] =
    match.innings.length > 1 ? ['all-out'] : ['all-out', 'ended-early'];
  const [reason, setReason] = useState<Reason>('all-out');
  if (!innings) return null;
  const { state, batting } = innings;

  return (
    <Sheet title={t('title')}>
      <p>
        {t('score', {
          team: names.team(batting),
          score: `${String(state.runs)}/${String(state.wickets)}`,
          overs: oversText(state),
        })}
      </p>
      {reasons.length > 1 && (
        <Choices
          title={t('why')}
          name="reason"
          columns={2}
          options={reasons.map((value) => ({ value, label: t(`reasons.${value}`) }))}
          value={reason}
          onChange={setReason}
        />
      )}
      <p className="text-sm text-fg-muted">{t(`hints.${reason}`)}</p>
      <Button
        variant="danger"
        size="lg"
        onClick={() => {
          onSave({ type: 'innings_ended', payload: { reason } });
        }}
      >
        {t('save')}
      </Button>
    </Sheet>
  );
}

/** For matches that stop before they are decided (FR-SC-09). */
export function EndMatchSheet({ onSave }: SheetProps) {
  const t = useTranslations('scoring.endMatch');
  const names = useNames();
  const [winner, setWinner] = useState<Side | 'none'>('none');
  return (
    <Sheet title={t('title')}>
      <p>{t('description')}</p>
      <Choices
        title={t('result')}
        name="winner"
        columns={3}
        options={[
          { value: 'none' as const, label: t('noResult') },
          ...sides.map((value) => ({ value, label: t('awarded', { team: names.team(value) }) })),
        ]}
        value={winner}
        onChange={setWinner}
      />
      <Button
        variant="danger"
        size="lg"
        onClick={() => {
          const payload = { winner: winner === 'none' ? null : winner };
          onSave({ type: 'match_ended', payload });
        }}
      >
        {t('save')}
      </Button>
    </Sheet>
  );
}
