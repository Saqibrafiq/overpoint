import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '../../../test/render';
import GlobalError from '../global-error';
import ErrorPage from './error';

vi.mock('@/shared/lib/report', () => ({
  createReference: () => '7f3c-91ab',
  reportError: vi.fn(),
  shouldReport: () => true,
}));
vi.mock('../fonts', () => ({ fontVariables: '' }));

function setOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);
}

describe('ErrorPage', () => {
  it('shows the reference and retries', () => {
    const retry = vi.fn();
    renderWithIntl(<ErrorPage error={new Error('boom')} retry={retry} />, 'de');

    expect(screen.getByText(/7f3c-91ab/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Noch einmal versuchen' }));

    expect(retry).toHaveBeenCalledOnce();
  });

  it('shows the offline page without a connection and retries once it returns', () => {
    const retry = vi.fn();
    setOnline(false);
    const { unmount } = renderWithIntl(<ErrorPage error={new Error('boom')} retry={retry} />);
    expect(screen.getByRole('heading', { name: 'You’re offline' })).toBeInTheDocument();
    expect(retry).not.toHaveBeenCalled();

    setOnline(true);
    act(() => {
      window.dispatchEvent(new Event('online'));
    });
    unmount();

    expect(retry).toHaveBeenCalledOnce();
  });
});

describe('GlobalError', () => {
  beforeEach(() => {
    // Testing Library renders into a <div>, where React warns about a nested <html>.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
  });

  it('works without any provider, in the language of the URL', () => {
    window.history.pushState(null, '', '/de/match/1');
    renderWithIntl(<GlobalError error={new Error('boom')} />);

    expect(
      screen.getByRole('heading', { name: 'Bei uns ist etwas kaputtgegangen' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Fehler-ID 7f3c-91ab')).toBeInTheDocument();
  });
});
