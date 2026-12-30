import { describe, expect, it } from 'vitest';
import { matches } from '../testing/setup';
import { parseNames } from './names';
import { matchesIn, suggestionsFrom, venueOf } from './overview';

describe('the list of matches', () => {
  it('starts with the next match, and with the latest finished one', () => {
    const ids = (group: Parameters<typeof matchesIn>[0]) =>
      matchesIn(group, matches).map(({ id }) => id);
    expect(ids('live')).toEqual(['foxes']);
    expect(ids('upcoming')).toEqual(['hawks', 'ravens']);
    expect(ids('finished')).toEqual(['comets', 'strikers']);
  });

  it('knows home from away once the club has entered its grounds', () => {
    expect(venueOf('harbour oval', ['Harbour Oval'])).toBe('home');
    expect(venueOf('Clifftop Park', ['Harbour Oval'])).toBe('away');
    expect(venueOf('Clifftop Park', [])).toBeNull();
    expect(venueOf(null, ['Harbour Oval'])).toBeNull();
  });

  it('suggests everything once', () => {
    expect(suggestionsFrom(['Foxes', null, 'Comets', 'Foxes'])).toEqual(['Comets', 'Foxes']);
  });
});

describe('a pasted list of names', () => {
  it.each([
    ['numbered lines', '1. H. Brandt\r\n2) O. Keane\n\n 3 - M. Sato', 3],
    ['bullets', '- H. Brandt\n• O. Keane\n* M. Sato', 3],
    ['one line with commas', 'H. Brandt, O. Keane; M. Sato', 3],
    ['commas inside lines', 'Brandt, H.\nKeane, O.', 2],
    ['nothing', ' \n ', 0],
  ])('is read from %s', (_name, text, count) => {
    expect(parseNames(text)).toHaveLength(count);
  });

  it('keeps names as they are', () => {
    expect(parseNames('11 W.  Marsh\n12 X')).toEqual(['W. Marsh', 'X']);
  });
});
