import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithIntl } from '../../../test/render';
import HomePage from './page';

describe('HomePage', () => {
  it.each([
    ['en', 'Every match, explained.'],
    ['de', 'Jedes Spiel, erklärt.'],
  ] as const)('renders in %s', (locale, tagline) => {
    renderWithIntl(<HomePage />, locale);

    expect(screen.getByRole('heading', { level: 1, name: 'Overpoint' })).toBeInTheDocument();
    expect(screen.getByText(tagline)).toBeInTheDocument();
  });
});
