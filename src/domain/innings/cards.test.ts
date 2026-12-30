import { describe, expect, it } from 'vitest';
import { ball, innings, out, play, repeat } from '../testing/builders';

const single = ball({ batterRuns: 1 });
const wide = ball({ extras: { wides: 1 } });

describe('batting card', () => {
  it('counts runs, balls faced and boundaries', () => {
    const state = play(
      innings(),
      ball({ batterRuns: 4 }),
      ball({ batterRuns: 6 }),
      ball({ batterRuns: 4, nonBoundary: true }),
      ball({ batterRuns: 6, extras: { noBalls: 1 } }),
      wide,
      ball({ extras: { legByes: 2 } }),
    );

    expect(state.batters).toEqual([
      { player: 'asha', runs: 20, balls: 5, fours: 1, sixes: 2 },
      { player: 'bela', runs: 0, balls: 0, fours: 0, sixes: 0 },
    ]);
  });

  it('records how a batter was out and who bowled', () => {
    const caught = { kind: 'caught', playerOut: 'asha', fielders: ['dev'] } as const;

    const [card] = play(innings(), ball({ dismissals: [caught] })).batters;

    expect(card?.dismissal).toEqual({ ...caught, bowler: 'cole' });
  });

  it('lists a batter who was timed out without facing', () => {
    const state = play(innings(), ball(out('timed out', 'dina')));

    expect(state.batters.at(-1)).toMatchObject({ player: 'dina', balls: 0 });
    expect(state.wickets).toBe(1);
  });

  it('lets a batter who retired hurt come back and carry on', () => {
    const retired = play(innings(), single, ball(out('retired hurt')));
    expect(retired.wickets).toBe(0);
    expect(retired.batters[0]?.dismissal?.kind).toBe('retired hurt');

    const back = play(
      retired,
      ball({ batter: 'dina' }),
      ball({ batter: 'bela', nonStriker: 'asha' }),
      single,
    );

    expect(back.batters[0]).toEqual({ player: 'asha', runs: 2, balls: 3, fours: 0, sixes: 0 });
  });
});

describe('bowling card', () => {
  it('charges wides and no-balls to the bowler, but not byes', () => {
    const state = play(
      innings(),
      wide,
      ball({ extras: { noBalls: 1, byes: 1 } }),
      ball({ extras: { byes: 4 } }),
      ball(out('bowled')),
    );

    expect(state.bowlers).toEqual([
      { player: 'cole', legalBalls: 2, maidens: 0, runs: 2, wickets: 1, wides: 1, noBalls: 1 },
    ]);
  });

  it('gives no wicket for a run out', () => {
    const state = play(innings(), ball(out('run out')));

    expect(state.bowlers[0]?.wickets).toBe(0);
    expect(state.wickets).toBe(1);
  });

  it('counts an over with only leg byes as a maiden', () => {
    const state = play(innings(), ...repeat(5, ball()), ball({ extras: { legByes: 1 } }));

    expect(state.bowlers[0]?.maidens).toBe(1);
  });

  it.each([
    ['a wide spoils it', [...repeat(6, ball())].toSpliced(2, 0, wide)],
    ['two bowlers share it', [...repeat(3, ball()), ...repeat(3, ball({ bowler: 'dev' }))]],
    ['it is not complete', repeat(5, ball())],
  ])('gives no maiden when %s', (_name, deliveries) => {
    const { bowlers } = play(innings(), ...deliveries);

    expect(bowlers.every(({ maidens }) => maidens === 0)).toBe(true);
  });
});

describe('partnerships and fall of wickets', () => {
  it('starts a new partnership when a batter is replaced', () => {
    const state = play(
      innings(),
      single,
      ball({ batter: 'bela', nonStriker: 'asha', extras: { wides: 1 } }),
      ball({ batter: 'bela', nonStriker: 'asha', ...out('lbw', 'bela') }),
      ball({ batter: 'dina', nonStriker: 'asha', batterRuns: 2 }),
    );

    expect(state.partnerships).toEqual([
      { batters: ['asha', 'bela'], runs: 2, balls: 2 },
      { batters: ['dina', 'asha'], runs: 2, balls: 1 },
    ]);
    expect(state.fallOfWickets).toEqual([{ player: 'bela', runs: 2, over: 0, ball: 2 }]);
  });
});
