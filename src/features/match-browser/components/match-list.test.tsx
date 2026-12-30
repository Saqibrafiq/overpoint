import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing';
import { describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '../../../../test/render';
import { server } from '../../../../test/msw/server';
import { summary } from '../testing/summaries';
import { MatchList } from './match-list';

const list = {
  matches: [summary()],
  total: 60,
  suggestion: null,
  seasons: ['2024', '2023/24'],
  pages: 1,
};

function renderList(searchParams = '', props: Partial<Parameters<typeof MatchList>[0]> = {}) {
  const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>();
  renderWithIntl(
    <NuqsTestingAdapter searchParams={searchParams} onUrlUpdate={onUrlUpdate} hasMemory>
      <MatchList {...list} {...props} />
    </NuqsTestingAdapter>,
  );
  return { lastUrl: () => onUrlUpdate.mock.lastCall?.[0].queryString };
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('MatchList', () => {
  it('filters by a chosen option and starts at the first page again', async () => {
    const { lastUrl } = renderList('?pages=3');
    fireEvent.click(button('Format'));
    fireEvent.click(await screen.findByRole('option', { name: 'One-day' }));
    await waitFor(() => {
      expect(lastUrl()).toBe('?format=ODI');
    });
    expect(await screen.findByRole('button', { name: 'Format: One-day' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('removes one filter with "Any" and all with "Clear filters"', async () => {
    const { lastUrl } = renderList('?format=T20&season=2024');
    fireEvent.click(button('Season: 2024'));
    fireEvent.click(await screen.findByRole('option', { name: 'Any' }));
    await waitFor(() => {
      expect(lastUrl()).toBe('?format=T20');
    });
    fireEvent.click(button('Clear filters'));
    await waitFor(() => {
      expect(lastUrl()).toBe('');
    });
  });

  it('loads the competitions when their filter opens', async () => {
    server.use(http.get('*/api/competitions', () => HttpResponse.json(['Asia Cup'])));
    const { lastUrl } = renderList();
    fireEvent.click(button('Competition'));
    expect(screen.getByText('Loading…')).toBeInTheDocument();
    fireEvent.click(await screen.findByRole('option', { name: 'Asia Cup' }));
    await waitFor(() => {
      expect(lastUrl()).toBe('?competition=Asia+Cup');
    });
  });

  it('says so if the competitions fail to load', async () => {
    server.use(http.get('*/api/competitions', () => new HttpResponse(null, { status: 404 })));
    renderList();
    fireEvent.click(button('Competition'));
    expect(await screen.findByText(/didn’t load/)).toBeInTheDocument();
  });

  it('sorts, and shows more matches', async () => {
    const { lastUrl } = renderList();
    fireEvent.click(screen.getByRole('radio', { name: 'Closest finish' }));
    await waitFor(() => {
      expect(lastUrl()).toBe('?sort=closest');
    });
    await waitFor(() => {
      expect(button('Load 20 more')).toHaveAttribute('aria-disabled', 'false');
    });
    fireEvent.click(button('Load 20 more'));
    await waitFor(() => {
      expect(lastUrl()).toBe('?sort=closest&pages=2');
    });
  });

  it('ignores invalid values in the URL', () => {
    renderList('?format=Test&sort=random&pages=-4');
    expect(button('Format')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('radio', { name: 'Newest' })).toBeChecked();
  });

  it('stops after the last page', () => {
    renderList('', { pages: 25 });
    expect(screen.queryByRole('button', { name: 'Load 20 more' })).not.toBeInTheDocument();
    expect(screen.getByText(/first 500 matches/)).toBeInTheDocument();
  });

  it('offers a better spelling if nothing was found', async () => {
    const empty = { matches: [], total: 0, suggestion: 'Pakistan' };
    const { lastUrl } = renderList('?q=pakistn', empty);
    expect(screen.getByRole('heading', { name: 'No matches for “pakistn”' })).toBeInTheDocument();
    fireEvent.click(button('Search “Pakistan”'));
    await waitFor(() => {
      expect(lastUrl()).toBe('?q=Pakistan');
    });
    await waitFor(() => {
      expect(screen.getByRole('searchbox')).toHaveValue('Pakistan');
    });
  });

  it('searches as the visitor types', async () => {
    const { lastUrl } = renderList('?q=india');
    const field = screen.getByRole('searchbox', { name: 'Search matches' });
    fireEvent.change(field, { target: { value: 'sri lanka ' } });
    await waitFor(() => {
      expect(lastUrl()).toBe('?q=sri+lanka');
    });
    fireEvent.change(field, { target: { value: '' } });
    await waitFor(() => {
      expect(lastUrl()).toBe('');
    });
    expect(field).toBeInTheDocument();
  });

  it('explains when filters exclude everything', () => {
    renderList('?format=ODI', { matches: [], total: 0 });
    const heading = screen.getByRole('heading', { name: 'No matches found' });
    expect(within(heading.parentElement ?? heading).getByRole('button')).toHaveTextContent(
      'Clear filters',
    );
  });
});
