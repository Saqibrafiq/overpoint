'use client';

import { Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@/shared/lib/cn';
import { Link } from '@/shared/i18n/navigation';
import { Button } from '@/shared/ui/button';
import { ChoiceCard } from '@/shared/ui/choice-card';
import { EmptyState } from '@/shared/ui/feedback/empty-state';
import type { SetupClub } from '../server/read-setup';
import { Opponents } from './opponents';
import { type StepProps, useSetup } from './setup-context';
import { ChoiceGroup, StepForm } from './step-form';

type Player = SetupClub['players'][number];

interface OurPlayersProps {
  picked: readonly string[];
  size: number;
  onChange: (picked: string[]) => void;
}

function PlayerCard({ player, picked, size, onChange }: OurPlayersProps & { player: Player }) {
  const t = useTranslations('matchSetup.players');
  const place = picked.indexOf(player.id) + 1;
  const isPicked = place > 0;
  const isFull = !isPicked && picked.length >= size;
  const details = [
    player.battingHand && t(`bats.${player.battingHand}`),
    player.bowlingStyle,
  ].filter(Boolean);

  return (
    <ChoiceCard
      type="checkbox"
      title={player.displayName}
      description={isFull ? t('full') : details.join(' · ')}
      checked={isPicked}
      disabled={isFull}
      onChange={() => {
        onChange(isPicked ? picked.filter((id) => id !== player.id) : [...picked, player.id]);
      }}
    >
      {isPicked && (
        <span className="font-mono">
          <span className="sr-only">{t('place')} </span>
          {place}
        </span>
      )}
    </ChoiceCard>
  );
}

/** Picks the club's players. The order in which they are picked is the batting order. */
function OurPlayers(props: OurPlayersProps) {
  const t = useTranslations('matchSetup.players');
  const { club } = useSetup();
  const { picked, size } = props;
  const players = new Map(club.players.map((player) => [player.id, player]));
  const playing = picked.flatMap((id) => players.get(id) ?? []);
  const others = club.players.filter(
    ({ id, archivedAt }) => archivedAt === null && !picked.includes(id),
  );
  const cards = (list: Player[]) =>
    list.map((player) => <PlayerCard key={player.id} player={player} {...props} />);

  if (playing.length + others.length === 0) {
    return (
      <EmptyState
        headingLevel="h2"
        icon={<Users aria-hidden />}
        title={t('empty.title')}
        description={t('empty.description')}
        action={
          <Button variant="secondary" asChild>
            <Link href={`/club/${club.id}`}>{t('empty.action')}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <ChoiceGroup title={t('ours', { count: playing.length, size })}>
      <div className="flex flex-col gap-2">
        {playing.length === 0 && <p className="text-sm text-fg-muted">{t('hint')}</p>}
        {cards(playing)}
        {others.length > 0 && playing.length > 0 && (
          <p className="pt-2 text-sm font-medium text-fg-muted">{t('notPlaying')}</p>
        )}
        {cards(others)}
      </div>
    </ChoiceGroup>
  );
}

/** Who plays for both teams (FR-MS-03). Small screens show one team at a time. */
export function PlayersStep(props: StepProps & { step: 'players' | 'opponents' }) {
  const { draft, change, save, step, ...status } = props;
  const t = useTranslations('matchSetup');
  const { playersPerSide } = draft.rules;
  const visibleFor = (team: typeof step) => cn('min-w-0', step !== team && 'hidden lg:block');

  return (
    <StepForm
      step={step}
      submitLabel={t('steps.next.toss')}
      smallScreenNext={
        step === 'players'
          ? {
              label: t('steps.next.opponents'),
              onClick: () => {
                save('opponents');
              },
            }
          : undefined
      }
      onSubmit={() => {
        save('toss');
      }}
      {...status}
    >
      <div className="grid gap-8 lg:grid-cols-2">
        <div className={visibleFor('players')}>
          <OurPlayers
            picked={draft.home}
            size={playersPerSide}
            onChange={(home) => {
              change({ home });
            }}
          />
        </div>
        <div className={visibleFor('opponents')}>
          <Opponents
            teamName={draft.details.opponentName}
            names={draft.away}
            size={playersPerSide}
            onChange={(away) => {
              change({ away });
            }}
          />
        </div>
      </div>
    </StepForm>
  );
}
