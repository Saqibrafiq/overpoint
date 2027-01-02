import { expect, it } from 'vitest';
import { dots, score, underWay } from '@/domain/testing/match';
import type { MatchState } from '@/domain/events/state';
import { creaseOf, type Wicket } from './balls';
import { planWicket } from './wicket-plan';

const bowled: Wicket = { how: 'bowled', kind: 'normal', runs: 0, playerOut: 'h1', fielder: null };

function plan(match: MatchState, wicket: Partial<Wicket> = {}, incoming: string | null = null) {
  const state = match.innings.at(-1)?.state;
  if (!state) throw new Error('no innings');
  const crease = creaseOf(state, state.currentOver.bowlers.at(-1) ?? 'a11');
  return planWicket(match, crease, { ...bowled, ...wicket, incoming });
}

it('brings in the next batter, who faces', () => {
  expect(plan(underWay())).toMatchObject({
    ball: { incomingBatter: 'h3' },
    pair: ['h3', 'h2'],
    score: { runs: 0, wickets: 1 },
  });
});

it('brings in someone else if the scorer says so', () => {
  expect(plan(underWay(), {}, 'h7')).toMatchObject({ ball: { incomingBatter: 'h7' } });
  expect(plan(underWay(), {}, 'nobody')).toMatchObject({ ball: { incomingBatter: 'h3' } });
});

it('knows who faces after a run out', () => {
  const runOut = { how: 'run out', runs: 1, playerOut: 'h2' } as const;
  expect(plan(underWay(), runOut)).toMatchObject({
    pair: ['h3', 'h1'],
    score: { runs: 1, wickets: 1 },
  });
});

it('needs nobody after the last wicket or the last ball', () => {
  expect(plan(underWay({ home: 2 }))).toMatchObject({ waiting: [], pair: [] });
  const lastBall = score(underWay({ oversPerInnings: 5, maxOversPerBowler: null }), ...dots(29));
  const { ball } = plan(lastBall) ?? {};
  expect(ball).not.toHaveProperty('incomingBatter');
});

it('lets the last batter go on alone where the league allows it', () => {
  const alone = plan(underWay({ home: 2, lastManStands: true }));
  expect(alone).toMatchObject({ waiting: [], score: { wickets: 1 } });
});

it('refuses what can not be out', () => {
  const freeHit = score(underWay(), { extras: { noBalls: 1 } });
  expect(plan(freeHit)).toBeNull();
});
