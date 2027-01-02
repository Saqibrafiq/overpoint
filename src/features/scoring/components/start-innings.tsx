'use client';

import { ArrowLeftRight, ChevronDown, Play } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import type { MatchState } from '@/domain/events/state';
import { Button } from '@/shared/ui/button';
import { ChoiceCard } from '@/shared/ui/choice-card';
import { battingNext, type EventDraft, opponentOf } from '../domain/match-view';
import { useMatch, useNames } from './match-context';
import { ScreenFrame } from './screen-frame';

const shownAtFirst = 4;

interface PlayerListProps {
  title: string;
  players: readonly string[];
  /** Stay visible in the short list. */
  picked: readonly string[];
  children: (player: string) => ReactNode;
}

/** The first few are usually enough. The others are one tap away. */
function PlayerList({ title, players, picked, children }: PlayerListProps) {
  const t = useTranslations('scoring.start');
  const [showsAll, setShowsAll] = useState(false);
  const shown = players.filter(
    (player, index) => showsAll || index < shownAtFirst || picked.includes(player),
  );
  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{title}</legend>
      {shown.map(children)}
      {shown.length < players.length && (
        <Button
          variant="ghost"
          size="lg"
          onClick={() => {
            setShowsAll(true);
          }}
        >
          <ChevronDown aria-hidden />
          {t('showAll', { count: players.length })}
        </Button>
      )}
    </fieldset>
  );
}

interface StartInningsProps {
  match: MatchState | null;
  target: number | null;
  back: ReactNode;
  notice: ReactNode;
  onStart: (drafts: EventDraft[]) => void;
}

/** Who opens the batting and the bowling (FR-SC-01). */
export function StartInnings({ match, target, back, notice, onStart }: StartInningsProps) {
  const t = useTranslations('scoring.start');
  const names = useNames();
  const { rules, toss, lineups } = useMatch();
  const inningsPlayed = match?.innings.length ?? 0;
  const batting = battingNext({ toss }, inningsPlayed);
  const teams = match?.lineups ?? lineups;
  const batters = teams[batting];
  const bowlers = teams[opponentOf(batting)];
  // Most innings start with the first two of the line-up.
  const [openers, setOpeners] = useState(() => batters.slice(0, 2));
  const [bowler, setBowler] = useState<string | null>(null);
  const [striker, nonStriker] = openers;

  function start() {
    if (!striker || !nonStriker || !bowler) return;
    const started = { type: 'match_started', payload: { rules, lineups, toss } } as const;
    onStart([
      ...(match ? [] : [started]),
      { type: 'innings_started', payload: { batting, striker, nonStriker, bowler } },
    ]);
  }

  const team = names.team(batting);
  return (
    <ScreenFrame
      title={t(inningsPlayed === 0 ? 'first' : 'second')}
      subtitle={target === null ? t('toBat', { team }) : t('toBatTarget', { team, target })}
      back={back}
      notice={notice}
      footer={
        <Button size="lg" disabled={!striker || !nonStriker || !bowler} onClick={start}>
          <Play aria-hidden />
          {t('start')}
        </Button>
      }
    >
      <PlayerList title={t('batters')} players={batters} picked={openers}>
        {(player) => {
          const place = openers.indexOf(player);
          return (
            <ChoiceCard
              key={player}
              type="checkbox"
              title={names.player(player)}
              description={place === -1 ? '' : t(place === 0 ? 'facesFirst' : 'otherEnd')}
              checked={place !== -1}
              // Two are enough. Someone has to go before another one can come.
              disabled={place === -1 && openers.length === 2}
              onChange={() => {
                setOpeners((current) =>
                  current.includes(player)
                    ? current.filter((id) => id !== player)
                    : [...current, player],
                );
              }}
            >
              {place !== -1 && <span className="font-mono">{place + 1}</span>}
            </ChoiceCard>
          );
        }}
      </PlayerList>
      <Button
        variant="ghost"
        size="lg"
        disabled={openers.length < 2}
        onClick={() => {
          setOpeners((current) => current.toReversed());
        }}
      >
        <ArrowLeftRight aria-hidden />
        {t('swap')}
      </Button>
      <PlayerList title={t('bowler')} players={bowlers} picked={bowler ? [bowler] : []}>
        {(player) => (
          <ChoiceCard
            key={player}
            type="radio"
            name="bowler"
            title={names.player(player)}
            checked={player === bowler}
            onChange={() => {
              setBowler(player);
            }}
          />
        )}
      </PlayerList>
    </ScreenFrame>
  );
}
