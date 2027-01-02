'use client';

import { ChevronDown, Pause, Play, SkipBack, SkipForward } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Button } from '@/shared/ui/button';
import { Kbd } from '@/shared/ui/kbd';
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from '@/shared/ui/menu';
import { Slider } from '@/shared/ui/slider';
import type { Position } from '../domain/replay';
import { oversText } from '../domain/scorecard';
import { type Player, type Speed, speeds } from '../hooks/use-player';
import { useCricketText } from '@/shared/ui/cricket/use-cricket-text';
import { useInningsName } from './innings-name';

interface PlayerBarProps {
  player: Player;
  position: Position;
  lastStep: number;
}

function SpeedMenu({ player }: { player: Player }) {
  const t = useTranslations('replay.player');
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="secondary" size="sm" className="rounded-full">
          <span className="sr-only">{t('speed')}: </span>
          {player.speed}×
          <ChevronDown aria-hidden />
        </Button>
      </MenuTrigger>
      <MenuContent>
        <MenuRadioGroup
          aria-label={t('speed')}
          value={player.speed}
          onValueChange={(value) => {
            player.setSpeed(value as Speed);
          }}
        >
          {speeds.map((speed) => (
            <MenuRadioItem key={speed} value={speed}>
              {speed}×
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuContent>
    </Menu>
  );
}

function Buttons({ player, isAtEnd }: { player: Player; isAtEnd: boolean }) {
  const t = useTranslations('replay.player');
  const PlayIcon = player.isPlaying ? Pause : Play;
  return (
    <div className="flex items-center gap-1 md:gap-2">
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label={t('previous')}
        aria-disabled={player.step === 0}
        className="aria-disabled:opacity-40"
        onClick={() => {
          player.moveBall(-1);
        }}
      >
        <SkipBack aria-hidden />
      </Button>
      <Button
        size="icon-lg"
        aria-label={t(player.isPlaying ? 'pause' : 'play')}
        onClick={player.toggle}
      >
        <PlayIcon aria-hidden />
      </Button>
      <Button
        variant="ghost"
        size="icon-lg"
        aria-label={t('next')}
        aria-disabled={isAtEnd}
        className="aria-disabled:opacity-40"
        onClick={() => {
          player.moveBall(1);
        }}
      >
        <SkipForward aria-hidden />
      </Button>
    </div>
  );
}

/** Moves through the match. A card on large screens, a bar at the bottom of small ones. */
export function PlayerBar({ player, position, lastStep }: PlayerBarProps) {
  const t = useTranslations('replay.player');
  const shortcuts = useTranslations('replay.shortcuts');
  const inningsName = useInningsName();
  const { describe } = useCricketText();
  const { innings, state, ball } = position;
  const overs = oversText(state);

  return (
    <section
      aria-label={t('label')}
      data-bottom-bar
      className="sticky bottom-0 z-30 order-last -mx-4 flex flex-col gap-2 border-t bg-raised px-4 pt-3 pb-4 md:-mx-6 md:px-6 lg:static lg:z-auto lg:order-none lg:mx-0 lg:gap-5 lg:rounded-lg lg:border lg:bg-surface lg:p-7"
    >
      <p className="flex min-w-0 items-baseline gap-3 lg:border-b lg:pb-5">
        {ball && (
          <span className="font-mono text-mono-sm font-semibold lg:text-mono-lg">{ball.label}</span>
        )}
        <span className="truncate text-sm text-fg-muted lg:text-base lg:text-fg">
          {ball ? describe(ball.delivery) : t('before', { innings: inningsName(innings) })}
        </span>
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 lg:flex-nowrap">
        <div className="order-first w-full lg:order-1">
          <Slider
            label={t('position')}
            value={player.step}
            max={lastStep}
            valueText={`${inningsName(innings)}, ${overs}`}
            onValueChange={player.moveTo}
          />
        </div>
        <Buttons player={player} isAtEnd={player.step === lastStep} />
        <p className="font-mono text-mono-sm whitespace-nowrap text-fg-muted lg:order-2">
          {t('place', {
            innings: inningsName(innings, true),
            overs,
            maxOvers: state.rules.maxOvers,
          })}
        </p>
        <div className="flex items-center gap-4 lg:order-3">
          <SpeedMenu player={player} />
          <span aria-hidden className="flex gap-1.5 max-xl:hidden">
            <Kbd>{shortcuts('space')}</Kbd>
            <Kbd>←</Kbd>
            <Kbd>→</Kbd>
          </span>
        </div>
      </div>
    </section>
  );
}
