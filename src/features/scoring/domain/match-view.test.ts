import { describe, expect, it } from 'vitest';
import {
  dots,
  firstInnings,
  latest,
  matchStarted,
  record,
  score,
  secondInnings,
  underWay,
  wicket,
} from '@/domain/testing/match';
import {
  ballsOfOver,
  battingNext,
  bowlerOptions,
  bowlerOversText,
  lastPlay,
  oversText,
  preview,
  screenOf,
  waitingBatters,
} from './match-view';

const short = { oversPerInnings: 5, maxOversPerBowler: 1 };

describe('screenOf', () => {
  const ended = record(underWay(), { type: 'innings_ended', payload: { reason: 'ended-early' } });
  const over = record(ended, { type: 'match_ended', payload: { winner: null } });

  it.each([
    ['start', null, null],
    ['start', record(null, matchStarted()), null],
    ['pad', underWay(), 'a11'],
    ['bowler', score(underWay(), ...dots(6)), null],
    ['break', ended, null],
    ['result', over, null],
  ])('shows %s', (screen, match, bowler) => {
    expect(screenOf(match, bowler)).toBe(screen);
  });
});

it('knows who bats next', () => {
  const toss = { winner: 'home', decision: 'bowl' } as const;
  expect(battingNext({ toss }, 0)).toBe('away');
  expect(battingNext({ toss }, 1)).toBe('home');
});

it('offers the batters who are not out and not in, in order', () => {
  expect(waitingBatters(record(null, matchStarted()))).toEqual([]);
  const match = underWay({ home: 5 });
  expect(waitingBatters(match)).toEqual(['h3', 'h4', 'h5']);
  expect(waitingBatters(score(match, wicket()))).toEqual(['h3', 'h4', 'h5']);
  const hurt = record(match, {
    type: 'batter_retired',
    payload: { batter: 'h2', kind: 'retired hurt', incomingBatter: 'h3' },
  });
  expect(waitingBatters(hurt)).toEqual(['h2', 'h4', 'h5']);
});

describe('bowlerOptions', () => {
  it('puts those who can bowl on first, and says why others can not', () => {
    const match = score(underWay(short), ...dots(12));
    const options = bowlerOptions(match).map(({ player, problem }) => [player, problem]);
    expect(options.slice(0, 3)).toEqual([
      ['a10', 'consecutive-overs'],
      ['a11', 'bowler-limit-reached'],
      ['a1', null],
    ]);
    expect(options).toHaveLength(11);
  });

  it('is empty before the first innings', () => {
    expect(bowlerOptions(record(null, matchStarted()))).toEqual([]);
  });
});

it('finds the balls of an over, with wides', () => {
  const match = score(underWay(), ...dots(6), { extras: { wides: 1 } }, 4);
  expect(ballsOfOver(latest(match), 0)).toHaveLength(6);
  expect(ballsOfOver(latest(match), 1)).toHaveLength(2);
});

it('writes overs as cricketers do', () => {
  expect(oversText(latest(score(underWay(), ...dots(6))).state)).toBe('1');
  expect(oversText(latest(score(underWay(), ...dots(9))).state)).toBe('1.3');
  expect(bowlerOversText(15)).toBe('2.3');
  expect(bowlerOversText(12)).toBe('2');
});

describe('lastPlay', () => {
  it('is the last thing that still counts', () => {
    const match = score(underWay(), 1, 4);
    const four = match.events.at(-1);
    expect(lastPlay(match)?.id).toBe(four?.id);
    const undone = record(match, {
      type: 'delivery_undone',
      payload: { eventId: four?.id ?? '' },
    });
    expect(lastPlay(undone)).toMatchObject({ payload: { delivery: { batterRuns: 1 } } });
  });

  it('never is the start of the match', () => {
    expect(lastPlay(null)).toBeNull();
    expect(lastPlay(record(null, matchStarted()))).toBeNull();
    expect(lastPlay(record(null, matchStarted(), firstInnings))?.type).toBe('innings_started');
  });
});

it('takes back a correction before the ball itself', () => {
  const match = score(underWay(), 1);
  const ball = latest(match).balls[0];
  const corrections = ball ? [{ eventId: ball.eventId, ball: { delivery: ball.delivery } }] : [];
  const corrected = record(match, { type: 'delivery_corrected', payload: { corrections } });
  expect(lastPlay(corrected)?.type).toBe('delivery_corrected');
});

it('previews an event without changing the match', () => {
  const match = underWay();
  expect(preview(match, secondInnings)).toMatchObject({ ok: false });
  expect(preview(null, matchStarted())).toMatchObject({ ok: true });
  expect(match.events).toHaveLength(2);
});
