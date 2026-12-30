import { describe, expect, it } from 'vitest';
import { ball, innings, out, play, repeat } from '../testing/builders';
import { bringInBatter, openInnings, removeBatter } from './crease';

const opened = openInnings(innings(), { striker: 'asha', nonStriker: 'bela', bowler: 'cole' });
const start = opened.ok ? opened.value : innings();
const finished = play(innings({ maxOvers: 1 }), ...repeat(6, ball()));
const oneDown = play(start, ball(out('bowled')));

describe('bringing in a batter', () => {
  it('fills the empty end, whichever it is', () => {
    const nonStrikerOut = play(start, ball(out('run out', 'bela')));

    expect(bringInBatter(oneDown, 'dana')).toMatchObject({ value: { ends: { striker: 'dana' } } });
    expect(bringInBatter(nonStrikerOut, 'dana')).toMatchObject({
      value: { ends: { striker: 'asha', nonStriker: 'dana' } },
    });
  });

  it.each([
    { when: 'after the innings', state: finished, player: 'dana', error: 'innings-complete' },
    { when: 'who is already out', state: oneDown, player: 'asha', error: 'batter-already-out' },
    {
      when: 'who is already batting',
      state: oneDown,
      player: 'bela',
      error: 'same-player-at-both-ends',
    },
    { when: 'when both ends are taken', state: start, player: 'dana', error: 'no-empty-end' },
  ])('is refused $when', ({ state, player, error }) => {
    expect(bringInBatter(state, player)).toEqual({ ok: false, error });
  });
});

describe('batters who leave between balls', () => {
  it('can be timed out before they arrive', () => {
    expect(removeBatter(oneDown, 'dana', 'timed out')).toMatchObject({
      value: { wickets: 2, ends: { striker: null, nonStriker: 'bela' } },
    });
  });

  it('remembers the bowler of the last over, if there was one', () => {
    const afterOver = play(start, ...repeat(6, ball()));
    const leave = (state: typeof start) => removeBatter(state, 'asha', 'retired out');

    expect(leave(afterOver)).toMatchObject({
      value: { batters: [{ dismissal: { bowler: 'cole' } }, {}] },
    });
    const noBowler = { ...start, currentOver: { ...start.currentOver, bowlers: [] } };
    expect(leave(noBowler)).toMatchObject({
      value: { batters: [{ dismissal: { bowler: null } }] },
    });
  });

  it.each([
    ['after the innings', finished, 'asha', 'retired hurt', 'innings-complete'],
    ['who are already out', oneDown, 'asha', 'retired out', 'batter-already-out'],
    ['who are not batting', start, 'dana', 'retired hurt', 'not-at-the-crease'],
    ['as timed out while batting', oneDown, 'bela', 'timed out', 'not-at-the-crease'],
    ['as timed out with nobody missing', start, 'dana', 'timed out', 'no-empty-end'],
  ] as const)('are refused %s', (...[, state, player, kind, error]) => {
    expect(removeBatter(state, player, kind)).toEqual({ ok: false, error });
  });
});
