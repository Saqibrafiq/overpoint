import { useTranslations } from 'next-intl';
import type { MatchFile } from '@/shared/match-data/schema';
import { Badge } from '@/shared/ui/badge';
import { useRate } from '@/shared/ui/cricket/use-rate';
import { ScoreCell } from '@/shared/ui/cricket/score-cell';
import { scoreText } from '@/shared/ui/cricket/score-text';
import { Stat } from '@/shared/ui/cricket/stat';
import { useOutcome } from '@/shared/ui/cricket/use-outcome';
import type { Situation, scoreboard } from '../domain/scoreboard';
import { useInningsName } from './cricket-text';

type Board = ReturnType<typeof scoreboard>;

function Team({ side }: { side: Board['sides'][number] }) {
  const t = useTranslations('replay.board');
  const rate = useRate();
  const { score, isBatting } = side;
  return (
    <ScoreCell
      team={side.team}
      side={side.side}
      isActive={isBatting}
      score={score ? scoreText(score) : undefined}
      detail={
        score ? (
          <>
            {t('overs', { overs: score.overs })}
            <span className="max-md:hidden"> · {t('rate', { rate: rate(score.rate) })}</span>
          </>
        ) : (
          t('yetToBat')
        )
      }
      badge={
        isBatting && (
          <Badge tone={side.side === 'a' ? 'team-a' : 'team-b'} className="max-md:hidden">
            {t('batting')}
          </Badge>
        )
      }
    />
  );
}

/** The first figures: what matters most depends on the phase of the match. */
function SituationStats({ situation }: { situation: Situation }) {
  const t = useTranslations('replay.board');
  const rate = useRate();

  if (situation.type === 'chase') {
    const from = t('fromBalls', { count: situation.ballsLeft });
    return (
      <>
        <Stat label={t('need')} value={situation.needed} detail={from} />
        <Stat label={t('requiredRate')} value={rate(situation.rate)} detail={t('perOver')} />
      </>
    );
  }
  if (situation.type === 'setting') {
    return (
      <>
        <Stat label={t('runRate')} value={rate(situation.rate)} detail={t('perOver')} />
        <Stat label={t('ballsLeft')} value={situation.ballsLeft} detail={t('inInnings')} />
      </>
    );
  }
  return null;
}

/** Between and after the innings there is one thing to say. */
function Pause({ situation, match }: { situation: Situation; match: MatchFile }) {
  const t = useTranslations('replay.board');
  const outcome = useOutcome(match);

  if (situation.type === 'break' && situation.target !== null) {
    const from = t('fromBalls', { count: situation.balls });
    return (
      <Stat label={t('target')} value={situation.target} detail={from} className="col-span-3" />
    );
  }
  const texts = {
    break: [t('innings'), t('unknownTarget')],
    tied: [t('tied'), t('tiedDetail')],
    result: [t('result'), outcome],
  };
  const [label, text] = texts[situation.type as keyof typeof texts];
  return (
    <div className="col-span-3 flex flex-col gap-1">
      <dt className="text-overline text-fg-muted">{label}</dt>
      <dd className="font-medium">{text}</dd>
    </div>
  );
}

interface ScoreboardProps {
  board: Board;
  match: MatchFile;
}

/** Both teams and the state of the match at the current ball. */
export function Scoreboard({ board, match }: ScoreboardProps) {
  const t = useTranslations('replay.board');
  const inningsName = useInningsName();
  const { sides, situation, partnership, superOver } = board;
  const isPlaying = situation.type === 'setting' || situation.type === 'chase';

  return (
    <section
      aria-label={t('label')}
      className="flex flex-col gap-5 rounded-lg border bg-surface p-4 md:p-7 lg:flex-row lg:items-center lg:justify-between lg:gap-8"
    >
      <div className="grid grid-cols-2 gap-3 lg:flex lg:gap-8">
        <Team side={sides[0]} />
        <div className="lg:border-l lg:pl-8">
          <Team side={sides[1]} />
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-4 border-t pt-4 lg:flex lg:gap-8 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
        {isPlaying ? (
          <SituationStats situation={situation} />
        ) : (
          <Pause situation={situation} match={match} />
        )}
        {partnership && (
          <Stat
            label={t('partnership')}
            value={partnership.runs}
            detail={t('partnershipDetail', {
              balls: partnership.balls,
              wicket: partnership.wicket,
            })}
          />
        )}
      </dl>
      {superOver > 0 && (
        <Badge tone="accent" className="w-fit lg:self-start">
          {inningsName({ index: 0, superOver })}
        </Badge>
      )}
    </section>
  );
}
