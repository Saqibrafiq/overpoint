import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { MatchSummary } from '@/shared/match-data/index-schema';
import { renderWithIntl } from '../../../../test/render';
import { summary } from '../testing/summaries';
import { MatchRow } from './match-row';

describe('MatchRow', () => {
  it.each<[string, MatchSummary['outcome']]>([
    ['India won by 1 run', { type: 'win', winner: 1, by: 'runs', margin: 1 }],
    ['Pakistan won by 6 wickets', { type: 'win', winner: 0, by: 'wickets', margin: 6 }],
    ['India won by 9 runs (D/L)', { type: 'win', winner: 1, by: 'runs', margin: 9, method: 'D/L' }],
    ['India won, match awarded', { type: 'win', winner: 1, method: 'Awarded' }],
    ['Match tied', { type: 'tie' }],
    ['Tie · India won the super over', { type: 'tie', winner: 1, tiebreak: 'super-over' }],
    ['Tie · India won the bowl-out', { type: 'tie', winner: 1, tiebreak: 'bowl-out' }],
    ['No result', { type: 'no-result' }],
  ])('says "%s"', (text, outcome) => {
    renderWithIntl(<MatchRow match={summary({ outcome })} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('names the teams in batting order and links to the match', () => {
    renderWithIntl(<MatchRow match={summary()} />);
    const link = screen.getByRole('link', {
      name: 'India v Pakistan, 09 Jun 2024. India won by 5 runs',
    });
    expect(link).toHaveAttribute('href', '/en/match/1');
  });

  it('is translated', () => {
    renderWithIntl(<MatchRow match={summary({ gender: 'female' })} />, 'de');
    expect(screen.getByText('India gewann mit 5 Runs Vorsprung')).toBeInTheDocument();
    expect(screen.getByText('Frauen')).toBeInTheDocument();
  });

  it('says which team did not bat', () => {
    const [first] = summary().scores;
    renderWithIntl(<MatchRow match={summary({ scores: first ? [first] : [] })} />);
    expect(screen.getAllByText('Did not bat')).toHaveLength(1);
  });
});
