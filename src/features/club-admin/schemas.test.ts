import { describe, expect, it } from 'vitest';
import { clubSchema, newPlayerSchema } from './schemas';

const player = {
  displayName: ' Priya  Sharma ',
  shirtNumber: 7,
  battingHand: null,
  bowlingStyle: '  ',
  userId: null,
  adultConfirmed: true,
};

describe('players', () => {
  it('tidies names and treats an empty bowling style as unknown', () => {
    expect(newPlayerSchema.parse(player)).toMatchObject({
      displayName: 'Priya Sharma',
      bowlingStyle: null,
    });
  });

  it.each([
    { adultConfirmed: false },
    { displayName: ' ' },
    { shirtNumber: 1000 },
    { shirtNumber: 1.5 },
    { bowlingStyle: 'x'.repeat(41) },
    { userId: 'someone' },
  ])('refuses %j', (change) => {
    expect(newPlayerSchema.safeParse({ ...player, ...change }).success).toBe(false);
  });
});

it('refuses a club with an empty ground', () => {
  const club = { name: 'Club', shortName: 'C', defaultLanguage: 'en', defaultVisibility: 'public' };
  expect(clubSchema.safeParse({ ...club, grounds: ['Main ground'] }).success).toBe(true);
  expect(clubSchema.safeParse({ ...club, grounds: [''] }).success).toBe(false);
});
