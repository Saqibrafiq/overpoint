import { expect, it } from 'vitest';
import { score, underWay } from '@/domain/testing/match';
import { planDeparture } from './departure';

const hurt = { batter: 'h1', kind: 'retired hurt', incoming: null } as const;

it('brings in the next batter, or the one the scorer chose', () => {
  const match = score(underWay({ home: 5 }), 1);
  expect(planDeparture(match, hurt)).toMatchObject({
    draft: { payload: { batter: 'h1', incomingBatter: 'h3' } },
    waiting: ['h3', 'h4', 'h5'],
  });
  expect(planDeparture(match, { ...hurt, incoming: 'h5' })?.draft.payload.incomingBatter).toBe(
    'h5',
  );
});

it('needs nobody when the innings is over, and a batter who is in', () => {
  const match = underWay({ home: 2 });
  expect(planDeparture(match, { ...hurt, kind: 'retired out' })).toMatchObject({ waiting: [] });
  expect(planDeparture(match, { ...hurt, batter: 'h9' })).toBeNull();
});
