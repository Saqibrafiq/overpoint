'use client';

import { Activity, Play, Share2, Smartphone, Target, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import type { Toss } from '@/domain/events/events';
import { Link, useRouter } from '@/shared/i18n/navigation';
import { copyText } from '@/shared/lib/copy-text';
import { useSave } from '@/shared/lib/use-save';
import { Button } from '@/shared/ui/button';
import { ChoiceTile } from '@/shared/ui/choice-card';
import { TeamMonogram } from '@/shared/ui/cricket/team-monogram';
import { notify } from '@/shared/ui/feedback/notify';
import { type StepProps, useSetup } from './setup-context';
import { ChoiceGroup, StepForm } from './step-form';

/** The scorer opens this link on their phone and signs in. */
function SendLink({ title }: { title: string }) {
  const t = useTranslations('matchSetup.toss.link');

  async function send() {
    const { origin, pathname } = window.location;
    const url = `${origin}${pathname}/score`;
    // Phones offer their own way to send something. Closing it isn't an error.
    if ('share' in navigator) return navigator.share({ title, url }).catch(() => undefined);
    if (await copyText(url)) notify.success(t('copied'));
    else notify.error(t('failed'));
  }

  return (
    <div className="flex items-center gap-3 rounded-md border p-4">
      <Smartphone aria-hidden className="size-5 shrink-0 text-fg-muted" />
      <p className="flex-1 text-sm text-fg-muted">{t('hint')}</p>
      <Button variant="secondary" size="sm" onClick={() => void send()}>
        <Share2 aria-hidden />
        {t('send')}
      </Button>
    </div>
  );
}

const choices = [
  { decision: 'bat', icon: <Zap aria-hidden /> },
  { decision: 'bowl', icon: <Activity aria-hidden /> },
] as const;

/** Who won the toss and what they chose (FR-MS-04). It can wait until match day. */
export function TossStep({ draft, goTo, toss }: StepProps & { toss: Toss | null }) {
  const t = useTranslations('matchSetup');
  const { club, matchId, actions } = useSetup();
  const router = useRouter();
  const { save, isPending, errorMessage } = useSave();
  const [winner, setWinner] = useState(toss?.winner);
  const [decision, setDecision] = useState(toss?.decision);
  const [isIncomplete, setIsIncomplete] = useState(false);

  const names = { home: club.name, away: draft.details.opponentName };
  const sides = [
    { side: 'home', monogram: 'a' },
    { side: 'away', monogram: 'b' },
  ] as const;
  const list = `/club/${club.id}/matches`;

  function submit() {
    setIsIncomplete(!winner || !decision);
    if (!matchId || !winner || !decision) return;
    save(
      () => actions.saveToss(club.id, matchId, { winner, decision }),
      () => {
        router.push(`${list}/${matchId}/score`);
      },
    );
  }

  return (
    <StepForm
      step="toss"
      goTo={goTo}
      isPending={isPending}
      errorMessage={isIncomplete && !(winner && decision) ? t('toss.incomplete') : errorMessage}
      submitLabel={t('toss.save')}
      submitIcon={<Play aria-hidden />}
      onSubmit={submit}
    >
      <ChoiceGroup title={t('toss.winner')}>
        <div className="flex gap-3">
          {sides.map(({ side, monogram }) => (
            <ChoiceTile
              key={side}
              type="radio"
              name="winner"
              checked={winner === side}
              onChange={() => {
                setWinner(side);
              }}
              icon={<TeamMonogram team={names[side]} side={monogram} size="lg" />}
            >
              {names[side]}
            </ChoiceTile>
          ))}
        </div>
      </ChoiceGroup>
      <ChoiceGroup title={t('toss.decision')}>
        <div className="flex gap-3">
          {choices.map(({ decision: choice, icon }) => (
            <ChoiceTile
              key={choice}
              type="radio"
              name="decision"
              checked={decision === choice}
              onChange={() => {
                setDecision(choice);
              }}
              icon={icon}
            >
              {t(`toss.decisions.${choice}`)}
            </ChoiceTile>
          ))}
        </div>
      </ChoiceGroup>
      <div role="status" className="flex items-center gap-3 rounded-md bg-subtle p-4">
        <Target aria-hidden className="size-5 shrink-0 text-fg-accent" />
        <p>
          {winner && decision
            ? t(`toss.summary.${decision}`, {
                winner: names[winner],
                other: names[winner === 'home' ? 'away' : 'home'],
              })
            : t.rich('toss.later', {
                link: (text) => (
                  <Link href={list} className="rounded-xs underline underline-offset-4 focus-ring">
                    {text}
                  </Link>
                ),
              })}
        </p>
      </div>
      <SendLink title={t('teams', { club: names.home, opponent: names.away })} />
    </StepForm>
  );
}
