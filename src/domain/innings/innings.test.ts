import { describe, expect, it } from 'vitest';
import { ball, collapse, innings, out, play, repeat } from '../testing/builders';
import { addPenaltyRuns, applyDelivery, closeInnings, raiseTarget } from './innings';

const single = ball({ batterRuns: 1 });
const wide = ball({ extras: { wides: 1 } });

describe('overs', () => {
  it('completes after six legal balls, not counting wides and no-balls', () => {
    const noBall = ball({ extras: { noBalls: 1 } });
    const beforeLast = play(innings(), ...repeat(5, ball()), wide, noBall);
    expect(beforeLast).toMatchObject({
      completedOvers: 0,
      currentOver: { legalBalls: 5 },
      runs: 2,
    });

    expect(play(beforeLast, ball())).toMatchObject({
      completedOvers: 1,
      currentOver: { legalBalls: 0 },
    });
  });

  it.each([5, 7])('accepts an over the umpires ended after %i balls', (length) => {
    const start = innings({ miscountedOvers: { 0: length } });

    expect(play(start, ...repeat(length - 1, ball())).completedOvers).toBe(0);
    const next = play(start, ...repeat(length, ball()));
    expect(next.completedOvers).toBe(1);
    expect(play(next, ...repeat(6, ball())).completedOvers).toBe(2);
  });
});

describe('strike', () => {
  const asha = { striker: 'asha', nonStriker: 'bela' };
  const bela = { striker: 'bela', nonStriker: 'asha' };

  it.each([
    ['stays after a dot ball', [ball()], asha],
    ['changes after a single', [single], bela],
    ['changes at the end of the over', repeat(6, ball()), bela],
    ['stays after a single off the last ball', [...repeat(5, ball()), single], asha],
    ['stays after a plain wide', [wide], asha],
  ])('%s', (_name, deliveries, ends) => {
    expect(play(innings(), ...deliveries).ends).toEqual(ends);
  });

  it('gives a new batter the place of the one who is out', () => {
    expect(play(innings(), ball(out('caught'))).ends).toEqual({
      striker: null,
      nonStriker: 'bela',
    });
    expect(play(innings(), ball(out('run out', 'bela'))).ends).toEqual({
      striker: 'asha',
      nonStriker: null,
    });
  });

  it('puts a new batter at the other end after a wicket that ends the over', () => {
    const state = play(innings(), ...repeat(5, ball()), ball(out('bowled')));

    expect(state.ends).toEqual({ striker: 'bela', nonStriker: null });
  });
});

describe('end of the innings', () => {
  it('ends after ten wickets', () => {
    const nine = play(innings(), ...collapse(9));
    expect(nine.end).toBeNull();

    expect(play(nine, ...collapse(1, 10))).toMatchObject({ end: 'all-out', wickets: 10 });
  });

  it('ends after the last over', () => {
    expect(play(innings({ maxOvers: 1 }), ...repeat(6, ball())).end).toBe('overs');
  });

  it('ends as soon as the target is reached, even on a wide', () => {
    const state = innings({}, 3);
    const close = play(state, ball({ batterRuns: 2 }));
    expect(close.end).toBeNull();

    expect(play(close, wide).end).toBe('target');
  });

  it('prefers the target when the last ball both wins the match and ends the overs', () => {
    const state = play(innings({ maxOvers: 1 }, 1), ...repeat(5, ball()), single);

    expect(state.end).toBe('target');
  });

  it('can be closed when injuries leave no batter, or when rain stops play', () => {
    const state = play(innings(), single);
    expect(closeInnings(state, 'all-out').end).toBe('all-out');
    expect(closeInnings(state, 'ended-early').end).toBe('ended-early');

    const finished = play(innings({ maxOvers: 1 }), ...repeat(6, ball()));
    expect(closeInnings(finished, 'ended-early').end).toBe('overs');
  });
});

describe('penalty runs', () => {
  it('are added to the total only, and can complete a chase', () => {
    const state = addPenaltyRuns(innings({}, 6), 5);
    expect(state).toMatchObject({ runs: 5, end: null, bowlers: [], partnerships: [] });

    expect(addPenaltyRuns(state, 5).end).toBe('target');
  });

  it('do not change why an innings ended', () => {
    const finished = play(innings({ maxOvers: 1 }), ...repeat(6, ball()));

    expect(addPenaltyRuns(finished, 5)).toMatchObject({ runs: 5, end: 'overs' });
  });
});

describe('raiseTarget', () => {
  it('changes nothing without a target', () => {
    expect(raiseTarget(innings({}, 10), 5).target).toBe(15);
    expect(raiseTarget(innings(), 5).target).toBeNull();
  });
});

describe('impossible situations', () => {
  it('rejects a ball that breaks the Laws', () => {
    expect(applyDelivery(innings(), ball({ batterRuns: -1 }))).toEqual({
      ok: false,
      error: 'invalid-run-count',
    });
  });

  it('rejects a ball after the innings ended', () => {
    const finished = play(innings({ maxOvers: 1 }), ...repeat(6, ball()));

    expect(applyDelivery(finished, ball())).toEqual({ ok: false, error: 'innings-complete' });
  });

  it('rejects a batter who is already out', () => {
    const state = play(innings(), ball(out('bowled')));

    expect(applyDelivery(state, ball())).toEqual({ ok: false, error: 'batter-already-out' });
  });

  it('rejects more wickets than the team has', () => {
    const both = [...out('retired out', 'bela').dismissals, ...out('bowled').dismissals];

    expect(applyDelivery(innings({ maxWickets: 1 }), ball({ dismissals: both }))).toEqual({
      ok: false,
      error: 'too-many-wickets',
    });
  });

  it('never changes the state it was given', () => {
    const state = play(innings(), single);
    const before = structuredClone(state);

    play(state, ball({ batterRuns: 6 }), ball(out('bowled')));

    expect(state).toEqual(before);
  });
});

describe('random innings', () => {
  /** Small seeded generator, so that a failure can be repeated. */
  function randomNumbers(seed: number) {
    let value = seed;
    return (limit: number) => {
      value = (value * 48271) % 2147483647;
      return value % limit;
    };
  }

  function randomDelivery(random: (limit: number) => number, striker: string, other: string) {
    const outcomes = [
      ...[0, 0, 1, 1, 2, 3, 4, 6].map((batterRuns) => ({ batterRuns })),
      { extras: { wides: 1 + random(3) } },
      { extras: { noBalls: 1 }, batterRuns: random(5) },
      { extras: { legByes: 1 + random(4) } },
      out('bowled', striker),
      out('run out', other),
    ];
    const bowler = `bowler-${String(random(5))}`;
    return ball({
      batter: striker,
      nonStriker: other,
      bowler,
      ...outcomes[random(outcomes.length)],
    });
  }

  it.each(Array.from({ length: 50 }, (_, index) => index + 1))('adds up (seed %i)', (seed) => {
    const random = randomNumbers(seed);
    let state = innings();
    let nextBatter = 1;
    const comeIn = () => `batter-${String(nextBatter++)}`;

    while (state.end === null) {
      const { striker, nonStriker } = state.ends;
      state = play(state, randomDelivery(random, striker ?? comeIn(), nonStriker ?? comeIn()));
    }

    const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);
    const legByes = state.runs - sum(state.bowlers.map(({ runs }) => runs));
    expect(sum(state.partnerships.map(({ runs }) => runs))).toBe(state.runs);
    expect(legByes).toBeGreaterThanOrEqual(0);
    expect(state.batters.filter(({ dismissal }) => dismissal)).toHaveLength(state.wickets);
    expect(state.fallOfWickets).toHaveLength(state.wickets);
    expect(sum(state.bowlers.map(({ legalBalls }) => legalBalls))).toBe(
      state.completedOvers * 6 + state.currentOver.legalBalls,
    );
  });
});
