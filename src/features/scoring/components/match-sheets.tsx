import { Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Side } from '@/domain/events/events';
import type { MatchState } from '@/domain/events/state';
import { shareLink } from '@/shared/lib/share-link';
import { Button } from '@/shared/ui/button';
import { notify } from '@/shared/ui/feedback/notify';
import { StepperRow } from '@/shared/ui/setting-row';
import { TextField } from '@/shared/ui/text-field';
import { changeableTarget, type EventDraft, preview } from '../domain/match-view';
import type { SyncStatus } from '../sync/sync-runner';
import { Choices } from './choices';
import { useNames } from './match-context';
import { Sheet, type SheetProps } from './sheet';

export const sides: readonly Side[] = ['home', 'away'];

export function PenaltySheet({ onSave }: SheetProps) {
  const t = useTranslations('scoring.penalty');
  const names = useNames();
  const [team, setTeam] = useState<Side | null>(null);
  const [runs, setRuns] = useState(5);
  return (
    <Sheet title={t('title')}>
      <Choices
        title={t('who')}
        name="team"
        columns={2}
        options={sides.map((value) => ({ value, label: names.team(value) }))}
        value={team}
        onChange={setTeam}
      />
      <StepperRow
        label={t('runs')}
        hint={t('hint')}
        value={runs}
        min={1}
        max={10}
        onValueChange={setRuns}
      />
      <Button
        size="lg"
        disabled={!team}
        onClick={() => {
          if (team) onSave({ type: 'penalty_runs', payload: { team, runs } });
        }}
      >
        {t('save', { count: runs })}
      </Button>
    </Sheet>
  );
}

/** Overs that have begun can't be taken away again. */
function oversBegun(match: MatchState) {
  const state = match.innings.at(-1)?.state;
  if (!state || state.end) return 1;
  return Math.max(1, state.completedOvers + (state.currentOver.legalBalls > 0 ? 1 : 0));
}

/** Usually a bowler may bowl a fifth of the overs. */
const usualLimit = (overs: number, limit: number) => Math.min(limit, Math.ceil(overs / 5));

/** Rain or bad light: fewer overs, and a target that the umpires worked out (FR-SC-10). */
export function OversSheet({ match, onSave }: SheetProps) {
  const t = useTranslations('scoring.overs');
  const { oversPerInnings, maxOversPerBowler } = match.rules;
  const [overs, setOvers] = useState(oversPerInnings);
  const [limit, setLimit] = useState(maxOversPerBowler);
  const current = changeableTarget(match);
  const [target, setTarget] = useState(String(current ?? ''));

  const draft: EventDraft = {
    type: 'overs_reduced',
    payload: {
      oversPerInnings: overs,
      maxOversPerBowler: limit,
      ...(current !== null && { target: Number(target) }),
    },
  };
  const isValid = preview(match, draft).ok;
  return (
    <Sheet title={t('title')}>
      <StepperRow
        label={t('overs')}
        hint={t('oversHint', { overs: oversPerInnings })}
        value={overs}
        min={oversBegun(match)}
        max={oversPerInnings}
        onValueChange={(next) => {
          setOvers(next);
          if (maxOversPerBowler !== null) setLimit(usualLimit(next, maxOversPerBowler));
        }}
      />
      {limit !== null && maxOversPerBowler !== null && (
        <StepperRow
          label={t('limit')}
          hint={t('limitHint')}
          value={limit}
          min={1}
          max={maxOversPerBowler}
          onValueChange={setLimit}
        />
      )}
      {current === null ? (
        <p className="text-sm text-fg-muted">{t('targetLater')}</p>
      ) : (
        <>
          <TextField
            label={t('target')}
            inputMode="numeric"
            value={target}
            error={isValid ? undefined : t('invalidTarget')}
            onChange={(event) => {
              setTarget(event.target.value);
            }}
          />
          <p className="text-sm text-fg-muted">{t('targetHint')}</p>
        </>
      )}
      <Button
        size="lg"
        disabled={!isValid}
        onClick={() => {
          onSave(draft);
        }}
      >
        {t('save')}
      </Button>
    </Sheet>
  );
}

/** The other device takes over by itself. This only explains how (FR-SC-12). */
export function HandOverSheet({ sync }: { sync: SyncStatus }) {
  const t = useTranslations('scoring.handOver');
  const names = useNames();
  async function send() {
    const result = await shareLink({ title: names.title, url: window.location.href });
    if (result === 'copied') notify.success(t('copied'));
    if (result === 'failed') notify.error(t('failed'));
  }
  return (
    <Sheet title={t('title')}>
      <ol className="flex list-decimal flex-col gap-2 pl-5">
        <li>{t('steps.wait')}</li>
        <li>{t('steps.open')}</li>
        <li>{t('steps.take')}</li>
      </ol>
      <p role="status" className="rounded-sm bg-subtle p-3 text-sm">
        {t(sync.state === 'saved' ? 'ready' : 'waiting')}
      </p>
      <Button size="lg" onClick={() => void send()}>
        <Share2 aria-hidden />
        {t('send')}
      </Button>
    </Sheet>
  );
}
