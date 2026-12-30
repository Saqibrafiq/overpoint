import { describe, expect, it } from 'vitest';
import { summary } from '../testing/summaries';
import { createVocabulary, suggestSearch } from './suggest';

const vocabulary = createVocabulary([
  summary(),
  summary({ teams: ['Pakistan', 'Sri Lanka'], competition: "Women's Asia Cup" }),
]);
const suggest = (q: string) => suggestSearch(q, vocabulary);

describe('suggestSearch', () => {
  it.each([
    ['a wrong letter', 'pakisten', 'Pakistan'],
    ['a missing letter', 'pakstan', 'Pakistan'],
    ['swapped letters', 'pakistna', 'Pakistan'],
    ['one wrong word of several', 'india pakistn', 'india Pakistan'],
    ['a missing apostrophe', 'womans', "Women's"],
  ])('corrects %s', (_, typed, expected) => {
    expect(suggest(typed)).toBe(expected);
  });

  it.each([
    ['nothing is wrong', 'india'],
    ['a word is only started', 'pak'],
    ['nothing is similar', 'football'],
    ['a short word could be anything', 'xy'],
    ['one word stays unknown', 'pakistn football'],
    ['the search is empty', ' '],
  ])('suggests nothing if %s', (_, typed) => {
    expect(suggest(typed)).toBeNull();
  });
});
