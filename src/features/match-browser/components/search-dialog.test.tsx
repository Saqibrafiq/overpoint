import { fireEvent, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '../../../../test/render';
import { server } from '../../../../test/msw/server';
import { summary } from '../testing/summaries';
import { SearchDialog } from './search-dialog';

const push = vi.hoisted(() => vi.fn());
vi.mock('@/shared/i18n/navigation', () => ({ useRouter: () => ({ push }) }));

function openAndType(text: string) {
  renderWithIntl(<SearchDialog />);
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
  const input = screen.getByRole('combobox');
  fireEvent.change(input, { target: { value: text } });
  return input;
}

describe('SearchDialog', () => {
  beforeEach(() => {
    push.mockClear();
    server.use(
      http.get('*/api/matches', ({ request }) => {
        const q = new URL(request.url).searchParams.get('q');
        if (q === 'broken') return new HttpResponse(null, { status: 400 });
        const matches = q === 'nothing' ? [] : [summary()];
        return HttpResponse.json({ matches, total: matches.length * 12 });
      }),
    );
  });

  it.each([{ key: 'k', metaKey: true }, { key: 'K', ctrlKey: true }, { key: '/' }])(
    'opens with %o',
    (keys) => {
      renderWithIntl(<SearchDialog />);
      fireEvent.keyDown(window, keys);
      expect(screen.getByRole('dialog', { name: 'Search matches' })).toBeInTheDocument();
      expect(screen.getByText('Type a team, competition, venue or year.')).toBeInTheDocument();
    },
  );

  it('leaves / alone inside text fields', () => {
    renderWithIntl(
      <>
        <input aria-label="Other" />
        <SearchDialog />
      </>,
    );
    fireEvent.keyDown(screen.getByLabelText('Other'), { key: '/' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens a match', async () => {
    openAndType('india');
    fireEvent.click(await screen.findByRole('option', { name: /India v Pakistan/ }));
    expect(push).toHaveBeenCalledWith('/match/1');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows all results in the list', async () => {
    openAndType(' india ');
    fireEvent.click(await screen.findByRole('option', { name: 'Show all: 12 matches' }));
    expect(push).toHaveBeenCalledWith('/?q=india#matches');
  });

  it('says when nothing was found, and when the search failed', async () => {
    const input = openAndType('nothing');
    expect(screen.getByText('Searching…')).toBeInTheDocument();
    expect(await screen.findByText('No matches for “nothing”')).toBeInTheDocument();
    fireEvent.change(input, { target: { value: 'broken' } });
    expect(await screen.findByText(/Search isn’t working/)).toBeInTheDocument();
  });
});
