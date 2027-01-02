'use client';

import {
  ArrowLeftRight,
  Clock,
  Ellipsis,
  Flag,
  type LucideIcon,
  Pencil,
  RefreshCw,
  TriangleAlert,
  User,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import type { SyncStatus } from '../sync/sync-runner';
import { EndInningsSheet, EndMatchSheet } from './end-sheets';
import { HandOverSheet, OversSheet, PenaltySheet } from './match-sheets';
import { InjuredSheet, RetiredSheet } from './player-sheets';
import { Sheet, type SheetProps } from './sheet';

const sheets = {
  retired: RetiredSheet,
  injured: InjuredSheet,
  penalty: PenaltySheet,
  overs: OversSheet,
  endInnings: EndInningsSheet,
  endMatch: EndMatchSheet,
};
type Item = keyof typeof sheets | 'changeBowler' | 'handOver' | 'correct';

const icons: Record<Item, LucideIcon> = {
  retired: User,
  injured: TriangleAlert,
  changeBowler: RefreshCw,
  penalty: Flag,
  overs: Clock,
  handOver: ArrowLeftRight,
  correct: Pencil,
  endInnings: Flag,
  endMatch: X,
};

const groups: readonly { name: 'players' | 'match' | 'finish'; items: readonly Item[] }[] = [
  { name: 'players', items: ['retired', 'injured', 'changeBowler', 'penalty'] },
  { name: 'match', items: ['overs', 'handOver', 'correct'] },
  { name: 'finish', items: ['endInnings', 'endMatch'] },
];
const needInnings: ReadonlySet<Item> = new Set(['retired', 'injured', 'endInnings']);

interface MenuProps {
  isAvailable: (item: Item) => boolean;
  onPick: (item: Item) => void;
}

function Menu({ isAvailable, onPick }: MenuProps) {
  const t = useTranslations('scoring.more');
  return (
    <Sheet title={t('title')}>
      {groups.map(({ name, items }) => (
        <section key={name} className="flex flex-col gap-2">
          <h3 className="font-sans text-sm font-normal text-fg-muted">{t(`groups.${name}`)}</h3>
          <ul className="divide-y overflow-hidden rounded-md border">
            {items.filter(isAvailable).map((item) => {
              const Icon = icons[item];
              return (
                <li key={item}>
                  <button
                    type="button"
                    className={cn(
                      'flex min-h-13 w-full items-center gap-3 px-4 text-left font-medium focus-ring -outline-offset-2 hover:bg-hover',
                      name === 'finish' && 'text-fg-danger',
                    )}
                    onClick={() => {
                      onPick(item);
                    }}
                  >
                    <Icon aria-hidden className="size-5 shrink-0" />
                    {t(`items.${item}`)}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}

interface MoreProps extends SheetProps {
  sync: SyncStatus;
  onCorrect: () => void;
  /** Only while the bowler of an over was chosen, but has not bowled yet. */
  onChangeBowler?: (() => void) | undefined;
}

/** Everything that happens less often than once an over (FR-SC-08 to FR-SC-10, FR-SC-12). */
export function More({ match, sync, onSave, onCorrect, onChangeBowler }: MoreProps) {
  const t = useTranslations('scoring.more');
  const [open, setOpen] = useState<Item | 'menu' | null>(null);
  const innings = match.innings.at(-1);
  const isPlaying = innings?.state.end === null;
  const hasBalls = match.innings.some(({ balls }) => balls.length > 0);

  const isAvailable = (item: Item) => {
    if (item === 'changeBowler') return onChangeBowler !== undefined;
    if (item === 'correct') return hasBalls;
    return isPlaying || !needInnings.has(item);
  };
  const close = () => {
    setOpen(null);
  };
  const pick = (item: Item) => {
    if (item !== 'correct' && item !== 'changeBowler') {
      setOpen(item);
      return;
    }
    close();
    if (item === 'correct') onCorrect();
    else onChangeBowler?.();
  };

  const Current = open && open in sheets ? sheets[open as keyof typeof sheets] : null;
  return (
    <>
      <Button
        variant="ghost"
        size="icon-lg"
        className="-mr-2"
        aria-label={t('title')}
        onClick={() => {
          setOpen('menu');
        }}
      >
        <Ellipsis aria-hidden />
      </Button>
      <Dialog open={open !== null} onOpenChange={close}>
        {open === 'menu' && <Menu isAvailable={isAvailable} onPick={pick} />}
        {open === 'handOver' && <HandOverSheet sync={sync} />}
        {Current && (
          <Current
            match={match}
            onSave={(draft) => {
              close();
              onSave(draft);
            }}
          />
        )}
      </Dialog>
    </>
  );
}
