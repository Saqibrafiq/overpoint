'use client';

import { useTranslations } from 'next-intl';
import type { InningsState } from '@/domain/innings/state';
import { Card, CardHeader, CardTitle } from '@/shared/ui/card';
import { useRate } from '@/shared/ui/cricket/use-rate';
import { scoreText } from '@/shared/ui/cricket/score-text';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs';
import type { Position, Replay } from '../domain/replay';
import { battingRows, bowlingRows, extrasIn, oversText } from '../domain/scorecard';
import { useViewedInnings } from '../hooks/use-viewed-innings';
import { useCricketText } from '@/shared/ui/cricket/use-cricket-text';
import { useInningsName } from './innings-name';
import { InningsSwitch } from './innings-switch';
import { ScoreTable } from './score-table';

function Batting({ state }: { state: InningsState }) {
  const t = useTranslations('replay.scorecard');
  const { howOut } = useCricketText();
  const rate = useRate();

  return (
    <ScoreTable
      caption={t('batting')}
      nameHeader={t('batter')}
      columns={['runs', 'balls', 'fours', 'strikeRate']}
      rows={battingRows(state).map(({ player, dismissal, ...row }) => ({
        key: player,
        name: (
          <>
            {player}
            {row.onStrike && (
              <>
                <span aria-hidden> *</span>
                <span className="sr-only"> ({t('onStrike')})</span>
              </>
            )}
          </>
        ),
        detail: dismissal ? howOut(dismissal) : t('notOut'),
        values: [row.runs, row.balls, row.fours, rate(row.strikeRate, 0)],
        isActive: row.atCrease,
      }))}
    />
  );
}

function Bowling({ state }: { state: InningsState }) {
  const t = useTranslations('replay.scorecard');
  const rate = useRate();
  return (
    <ScoreTable
      caption={t('bowling')}
      nameHeader={t('bowler')}
      columns={['overs', 'maidens', 'runs', 'wickets', 'economy']}
      rows={bowlingRows(state).map(({ player, overs, maidens, runs, wickets, economy }) => ({
        key: player,
        name: player,
        values: [overs, maidens, runs, wickets, rate(economy, 1)],
      }))}
    />
  );
}

function Partnerships({ state }: { state: InningsState }) {
  const t = useTranslations('replay.scorecard');
  return (
    <ScoreTable
      caption={t('partnerships')}
      nameHeader={t('pair')}
      columns={['runs', 'balls']}
      rows={state.partnerships.map(({ batters, runs, balls }, index) => ({
        key: String(index),
        name: batters.join(', '),
        values: [runs, balls],
      }))}
    />
  );
}

/** Batting, bowling and partnerships up to the current ball. */
export function Scorecard({ replay, position }: { replay: Replay; position: Position }) {
  const t = useTranslations('replay.scorecard');
  const inningsName = useInningsName();
  const innings = useViewedInnings(replay, position);
  const { state, innings: shown, balls } = innings.viewed;
  const empty = balls === 0 ? <p className="text-sm text-fg-muted">{t('empty')}</p> : null;

  return (
    <Card>
      <CardHeader className="flex-wrap">
        <CardTitle>{t('title')}</CardTitle>
        <p className="text-sm text-fg-muted">
          {shown.team} · {inningsName(shown)}
        </p>
      </CardHeader>
      <InningsSwitch {...innings} />
      <Tabs defaultValue="batting">
        <TabsList className="max-w-full">
          <TabsTrigger className="lg:px-2 xl:px-3" value="batting">
            {t('batting')}
          </TabsTrigger>
          <TabsTrigger className="lg:px-2 xl:px-3" value="bowling">
            {t('bowling')}
          </TabsTrigger>
          <TabsTrigger className="lg:px-2 xl:px-3" value="partnerships">
            {t('partnerships')}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="batting">{empty ?? <Batting state={state} />}</TabsContent>
        <TabsContent value="bowling">{empty ?? <Bowling state={state} />}</TabsContent>
        <TabsContent value="partnerships">{empty ?? <Partnerships state={state} />}</TabsContent>
      </Tabs>
      <p className="font-mono text-mono-sm text-fg-muted">
        {t('totals', {
          extras: extrasIn(state),
          score: scoreText({ ...state, maxWickets: state.rules.maxWickets }),
          overs: oversText(state),
        })}
      </p>
    </Card>
  );
}
