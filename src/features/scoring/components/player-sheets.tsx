import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { MatchState } from '@/domain/events/state';
import { Button } from '@/shared/ui/button';
import { SelectField } from '@/shared/ui/select-field';
import { planDeparture } from '../domain/departure';
import { type EventDraft, opponentOf, preview } from '../domain/match-view';
import { Choices } from './choices';
import { useNames } from './match-context';
import { Sheet, type SheetProps } from './sheet';

const battersIn = (match: MatchState) => {
  const ends = match.innings.at(-1)?.state.ends;
  return [ends?.striker, ends?.nonStriker].filter((id) => typeof id === 'string');
};

interface NextPlayerProps {
  label: string;
  players: readonly string[];
  value: string;
  onChange: (player: string) => void;
}

function NextPlayer({ label, players, value, onChange }: NextPlayerProps) {
  const names = useNames();
  if (players.length === 0) return null;
  return (
    <SelectField
      label={label}
      value={value}
      options={players.map((id) => ({ value: id, label: names.player(id) }))}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    />
  );
}

/** A batter leaves without being dismissed (FR-SC-10). */
export function RetiredSheet({ match, onSave }: SheetProps) {
  const t = useTranslations('scoring.retired');
  const names = useNames();
  const batters = battersIn(match);
  const [batter, setBatter] = useState(batters[0] ?? '');
  const [kind, setKind] = useState<'retired hurt' | 'retired out'>('retired hurt');
  const [incoming, setIncoming] = useState<string | null>(null);
  const plan = planDeparture(match, { batter, kind, incoming });

  return (
    <Sheet title={t('title')}>
      <Choices
        title={t('who')}
        name="batter"
        columns={2}
        options={batters.map((value) => ({ value, label: names.player(value) }))}
        value={batter}
        onChange={setBatter}
      />
      <Choices
        title={t('why')}
        name="why"
        columns={2}
        options={[
          { value: 'retired hurt', label: t('hurt') },
          { value: 'retired out', label: t('out') },
        ]}
        value={kind}
        onChange={setKind}
      />
      <p className="text-sm text-fg-muted">{t(kind === 'retired out' ? 'outHint' : 'hurtHint')}</p>
      <NextPlayer
        label={t('next')}
        players={plan?.waiting ?? []}
        value={plan?.draft.payload.incomingBatter ?? ''}
        onChange={setIncoming}
      />
      <Button
        size="lg"
        disabled={!plan}
        onClick={() => {
          if (plan) onSave(plan.draft);
        }}
      >
        {t('save')}
      </Button>
    </Sheet>
  );
}

/** Everyone who may finish the over for a bowler. */
function planRelief(match: MatchState, chosen: string | null) {
  const innings = match.innings.at(-1);
  const bowler = innings?.state.currentOver.bowlers.at(-1);
  if (!innings || !bowler) return null;
  const team = opponentOf(innings.batting);
  const drafts = match.lineups[team].map((replacement): EventDraft<'player_replaced'> => ({
    type: 'player_replaced',
    payload: { team, player: bowler, replacement },
  }));
  const possible = drafts.filter((draft) => preview(match, draft).ok);
  return {
    bowler,
    players: possible.map(({ payload }) => payload.replacement),
    draft: possible.find(({ payload }) => payload.replacement === chosen) ?? possible[0],
  };
}

/** Who takes over from an injured player, and who else could. */
function planInjury(match: MatchState, player: string, chosen: string | null) {
  const relief = planRelief(match, chosen);
  if (relief?.bowler === player) {
    const { players, draft } = relief;
    return { isBowler: true, players, draft, next: draft?.payload.replacement };
  }
  const plan = planDeparture(match, { batter: player, kind: 'retired hurt', incoming: chosen });
  return {
    isBowler: false,
    players: plan?.waiting ?? [],
    draft: plan?.draft,
    next: plan?.draft.payload.incomingBatter,
  };
}

/** Someone can't go on: another batter comes in, or another bowler finishes the over (FR-SC-10). */
export function InjuredSheet({ match, onSave }: SheetProps) {
  const t = useTranslations('scoring.injured');
  const names = useNames();
  const batters = battersIn(match);
  const [player, setPlayer] = useState(batters[0] ?? '');
  const [chosen, setChosen] = useState<string | null>(null);

  const bowler = planRelief(match, null)?.bowler;
  const { isBowler, players, draft, next } = planInjury(match, player, chosen);
  const toOption = (role: 'batting' | 'bowling') => (value: string) => ({
    value,
    label: t(role, { name: names.player(value) }),
  });

  return (
    <Sheet title={t('title')}>
      <Choices
        title={t('who')}
        name="player"
        columns={2}
        options={[
          ...batters.map(toOption('batting')),
          ...(bowler ? [toOption('bowling')(bowler)] : []),
        ]}
        value={player}
        onChange={(value) => {
          setPlayer(value);
          setChosen(null);
        }}
      />
      <NextPlayer
        label={t(isBowler ? 'finishes' : 'comesIn')}
        players={players}
        value={next ?? ''}
        onChange={setChosen}
      />
      <p className="text-sm text-fg-muted">{t(isBowler ? 'bowlerHint' : 'batterHint')}</p>
      <Button
        size="lg"
        disabled={!draft}
        onClick={() => {
          if (draft) onSave(draft);
        }}
      >
        {t('save')}
      </Button>
    </Sheet>
  );
}
