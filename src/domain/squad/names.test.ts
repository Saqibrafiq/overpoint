import { describe, expect, it } from 'vitest';
import { displayName, toInitials } from './names';

describe('toInitials', () => {
  it.each([
    ['Priya Sharma', 'PS'],
    ['  anna-lena   van dyk ', 'AVD'],
    ['Özil', 'Ö'],
    ['𝒜da Lovelace', '𝒜L'],
    ['a b c d e f g h', 'ABCDEF'],
  ])('%s becomes %s', (name, initials) => {
    expect(toInitials(name)).toBe(initials);
  });
});

describe('displayName', () => {
  const player = {
    name: 'Priya Sharma',
    initials: 'PS',
    shirtNumber: 7,
    publicNameConsent: false,
    placeholder: 'Player 3',
  };
  const visitor = { isMember: false };
  const member = { isMember: true };

  it('shows the name to members, with or without consent', () => {
    expect(displayName(player, member)).toBe('Priya Sharma');
  });

  it('shows the name to visitors only with consent', () => {
    expect(displayName(player, visitor)).toBe('PS 7');
    expect(displayName({ ...player, publicNameConsent: true }, visitor)).toBe('Priya Sharma');
  });

  it('leaves out a missing shirt number, but not number 0', () => {
    expect(displayName({ ...player, shirtNumber: null }, visitor)).toBe('PS');
    expect(displayName({ ...player, shirtNumber: 0 }, visitor)).toBe('PS 0');
  });

  it('falls back to initials, then to the placeholder, when there is no name', () => {
    expect(displayName({ ...player, name: null }, member)).toBe('PS 7');
    expect(displayName({ ...player, name: null, initials: null }, member)).toBe('Player 3');
  });
});
