import { describe, expect, it } from 'vitest';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { summary } from '../testing/summaries';
import { findMatches, toSearchable } from './find-matches';
import { emptyQuery, type MatchQuery } from './query';

const win = (by: 'runs' | 'wickets', margin: number, method?: string) => ({
  type: 'win' as const,
  winner: 1 as const,
  by,
  margin,
  ...(method && { method }),
});
const chase = (runs: number) => ({
  outcome: win('wickets', 6),
  scores: [
    { team: 0 as const, runs: runs - 1, wickets: 5, overs: '20' },
    { team: 1 as const, runs, wickets: 4, overs: '19' },
  ],
});

function find(matches: MatchSummary[], query: Partial<MatchQuery>) {
  return findMatches(matches.map(toSearchable), { ...emptyQuery, ...query }).map(({ id }) => id);
}

describe('search', () => {
  const matches = [
    summary({ id: 'final' }),
    summary({
      id: 'women',
      gender: 'female',
      teams: ['São Tomé', 'New Zealand'],
      competition: "Women's Cup",
      season: '2023/24',
      date: '2023-12-01',
    }),
  ];

  it.each([
    ['nothing', null, ['final', 'women']],
    ['only spaces', '  ', ['final', 'women']],
    ['part of a team', 'indi', ['final']],
    ['both teams in any order and case', 'PAKISTAN india', ['final']],
    ['a team code', 'nz', ['women']],
    ['a venue', 'green park', ['final', 'women']],
    ['a year', '2023', ['women']],
    ['no accents', 'sao tome', ['women']],
    ['no apostrophe', 'womens', ['women']],
    ['a curly apostrophe', 'women’s', ['women']],
    ['words of different matches', 'india zealand', []],
  ])('finds matches by %s', (_, q, ids) => {
    expect(find(matches, { q })).toEqual(ids);
  });
});

describe('filters', () => {
  it.each<[string, Partial<MatchQuery>, Partial<MatchSummary>]>([
    ['format', { format: 'ODI' }, { format: 'ODI' }],
    ['gender', { gender: 'female' }, { gender: 'female' }],
    ['season', { season: '2007/08' }, { season: '2007/08' }],
    ['competition', { competition: 'Asia Cup' }, { competition: 'Asia Cup' }],
  ])('keeps only the chosen %s', (_, query, details) => {
    const matches = [summary({ id: 'other' }), summary({ id: 'chosen', ...details })];
    expect(find(matches, query)).toEqual(['chosen']);
  });

  const results = [
    summary({ id: 'runs', outcome: win('runs', 60) }),
    summary({ id: 'tight', outcome: win('runs', 5) }),
    summary({ id: 'wickets', outcome: win('wickets', 6) }),
    summary({ id: 'last-pair', outcome: win('wickets', 1) }),
    summary({ id: 'tie', outcome: { type: 'tie', winner: 0, tiebreak: 'super-over' } }),
    summary({ id: 'rain', outcome: { type: 'no-result' } }),
    summary({ id: 'awarded', outcome: { type: 'win', winner: 0, method: 'Awarded' } }),
    summary({ id: 'chased-200', ...chase(200) }),
    summary({ id: 'odi-250', format: 'ODI', ...chase(250) }),
    summary({ id: 'odi-300', format: 'ODI', ...chase(300) }),
    summary({ id: 'odi-10-runs', format: 'ODI', outcome: win('runs', 10) }),
  ];

  it.each<[NonNullable<MatchQuery['result']>, string[]]>([
    ['runs', ['runs', 'tight', 'odi-10-runs']],
    ['wickets', ['wickets', 'last-pair', 'chased-200', 'odi-250', 'odi-300']],
    ['tie', ['tie']],
    ['none', ['rain']],
    ['close', ['tight', 'last-pair', 'tie', 'odi-10-runs']],
    ['chase', ['chased-200', 'odi-300']],
  ])('finds results of kind "%s"', (result, ids) => {
    expect(find(results, { result })).toEqual(ids);
  });
});

describe('sorting', () => {
  it('keeps the order of the index, which is newest first', () => {
    expect(find([summary({ id: 'b' }), summary({ id: 'a' })], {})).toEqual(['b', 'a']);
  });

  it('puts the closest finishes first and undecided matches last', () => {
    const matches = [
      summary({ id: 'rain', outcome: { type: 'no-result' } }),
      summary({ id: '40 runs', outcome: win('runs', 40) }),
      summary({ id: '1 run by a rain rule', outcome: win('runs', 1, 'D/L') }),
      summary({ id: '1 wicket', outcome: win('wickets', 1) }),
      summary({ id: '1 run', outcome: win('runs', 1) }),
      summary({ id: 'tie', outcome: { type: 'tie' } }),
    ];
    expect(find(matches, { sort: 'closest' })).toEqual([
      'tie',
      '1 run by a rain rule',
      '1 run',
      '1 wicket',
      '40 runs',
      'rain',
    ]);
  });
});
