import { describe, expect, it } from 'vitest';
import type { Delivery } from '../delivery/delivery';
import {
  dots,
  latest,
  nextBall,
  record,
  refusal,
  score,
  secondInnings,
  underWay,
  wicket,
} from '../testing/match';
import type { ScoredBall } from './events';
import { foldEvents } from './fold';
import type { MatchState } from './state';

const undo = (eventId: string) => ({ type: 'delivery_undone', payload: { eventId } }) as const;
const lastId = (match: MatchState) => match.events.at(-1)?.id ?? '';

/** Changes recorded balls, by their position in the current innings. */
function correct(match: MatchState, changes: Record<number, Partial<Delivery>>) {
  const { balls } = latest(match);
  const corrections = Object.entries(changes).map(([index, change]) => {
    const ball = balls[Number(index)];
    if (!ball) throw new Error('no such ball');
    const scored: ScoredBall = { delivery: { ...ball.delivery, ...change } };
    return { eventId: ball.eventId, ball: scored };
  });
  return { type: 'delivery_corrected', payload: { corrections } } as const;
}

/** Everything that should be the same again after an undo. */
const withoutEvents = (match: MatchState) => ({ ...match, events: [] });

describe('undo', () => {
  it('takes back the last events one by one, back to the start', () => {
    const start = underWay();
    const steps = [start];
    for (const ball of [1, wicket(), { extras: { wides: 1 } }, 4]) {
      steps.push(score(steps.at(-1) ?? start, ball));
    }

    let match = steps.at(-1) ?? start;
    for (const before of steps.slice(0, -1).reverse()) {
      const undone = new Set(
        match.events.flatMap((event) =>
          event.type === 'delivery_undone' ? [event.payload.eventId] : [],
        ),
      );
      const last = match.events.findLast(
        ({ id, type }) => type === 'delivery_recorded' && !undone.has(id),
      );
      match = record(match, undo(last?.id ?? ''));
      expect(withoutEvents(match)).toEqual(withoutEvents(before));
    }
  });

  it('reopens an innings or a match', () => {
    const match = score(underWay(), 4);
    const closed = record(match, { type: 'innings_ended', payload: { reason: 'ended-early' } });
    expect(latest(record(closed, undo(lastId(closed)))).state.end).toBeNull();

    const abandoned = record(match, { type: 'match_ended', payload: { winner: null } });
    expect(record(abandoned, undo(lastId(abandoned))).outcome).toBeNull();
  });

  it('removes a ball from the middle that was entered twice', () => {
    const match = score(underWay(), 0, 4, 4, 0);
    const { eventId = '' } = latest(match).balls[1] ?? {};

    expect(latest(record(match, undo(eventId))).state).toMatchObject({
      runs: 4,
      currentOver: { legalBalls: 3 },
    });
  });

  it('refuses events that are unknown, permanent or already undone', () => {
    const match = score(underWay(), 1);
    expect(refusal(match, undo('e99'))).toBe('unknown-event');
    expect(refusal(match, undo('e1'))).toBe('unknown-event');
    expect(refusal(record(match, undo('e3')), undo('e3'))).toBe('unknown-event');
    expect(refusal(record(match, undo('e3')), undo('e4'))).toBe('unknown-event');
  });

  it('refuses to undo what later events depend on', () => {
    expect(refusal(score(underWay(), 1), undo('e2'))).toBe('innings-not-started');
  });
});

describe('corrections', () => {
  it('recalculate the match from any ball', () => {
    const match = score(underWay(), 0, 1, 0, 0);
    const corrected = record(match, correct(match, { 0: { batterRuns: 6 } }));

    expect(latest(corrected).state.runs).toBe(7);
    expect(latest(corrected).balls[0]?.eventId).toBe('e3');
    expect(latest(corrected).state.batters[0]).toMatchObject({ runs: 7, sixes: 1 });
  });

  it('use the latest version of a ball, and can be undone', () => {
    const match = score(underWay(), 0);
    const once = record(match, correct(match, { 0: { batterRuns: 2 } }));
    const twice = record(once, correct(once, { 0: { batterRuns: 4 } }));
    expect(latest(twice).state.runs).toBe(4);

    const undone = record(twice, undo(lastId(twice)));
    expect(latest(undone).state.runs).toBe(2);
  });

  it('can change who bowled, even when the bowler had no overs left', () => {
    const match = score(underWay(), ...dots(12));
    const bowler = { bowler: 'a11' };
    const second = Object.fromEntries([6, 7, 8, 9, 10, 11].map((index) => [index, bowler]));
    const corrected = record(match, correct(match, second));

    expect(latest(corrected).state.bowlers).toMatchObject([{ player: 'a11', legalBalls: 12 }]);
  });

  it('keep the shot direction with the ball', () => {
    const match = underWay();
    const four = nextBall(match, { batterRuns: 4 });
    const shot = { x: 0.6, y: -0.8 };
    const scored = record(match, { ...four, payload: { ...four.payload, shot } });

    expect(latest(scored).balls).toEqual([
      { eventId: 'e3', delivery: four.payload.delivery, shot },
    ]);
  });

  it('are refused when later balls no longer fit, and name the ball', () => {
    const match = score(underWay(), 0, 0);
    const corrected = correct(match, { 0: wicket()(underWay()) });
    const result = foldEvents([...match.events, { id: 'fix', sequence: 5, ...corrected }]);

    expect(result).toEqual({ ok: false, error: { eventId: 'e4', reason: 'batter-already-out' } });
  });

  it('fix a wrong batter given out together with the balls after it', () => {
    const runOut = (playerOut: string) =>
      ({ dismissals: [{ kind: 'run out', playerOut, fielders: [] }] }) as const;
    const match = score(underWay(), runOut('h1'), 0);
    const fixed = correct(match, { 0: runOut('h2'), 1: { batter: 'h1', nonStriker: 'h3' } });

    expect(refusal(match, correct(match, { 0: runOut('h2') }))).toBe('batter-already-out');
    expect(latest(record(match, fixed)).state).toMatchObject({
      wickets: 1,
      ends: { striker: 'h1', nonStriker: 'h3' },
    });
  });

  it('in the first innings change the target', () => {
    const first = score(underWay({ oversPerInnings: 5, maxOversPerBowler: null }), ...dots(30));
    const { eventId = '', delivery } = latest(first).balls[0] ?? {};
    const chase = record(first, secondInnings);
    expect(latest(chase).state.target).toBe(1);

    if (!delivery) throw new Error('no ball');
    const ball = { delivery: { ...delivery, batterRuns: 4 } };
    const corrected = record(chase, {
      type: 'delivery_corrected',
      payload: { corrections: [{ eventId, ball }] },
    });
    expect(latest(corrected).state.target).toBe(5);
  });

  it('apply only to balls that exist', () => {
    const match = score(underWay(), 1);
    const correction = correct(match, { 0: { batterRuns: 2 } });
    expect(refusal(record(match, undo('e3')), correction)).toBe('unknown-event');
    // Undoing a corrected ball removes the ball, whatever its latest version is.
    expect(latest(record(match, correction, undo('e3'))).state.runs).toBe(0);
  });
});
