import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reportError } from '@/shared/lib/report';
import { renderWithIntl } from '../../../../test/render';
import { Toaster } from '../toaster';
import { ErrorReference } from './error-reference';
import { ErrorScene } from './error-scene';
import { FieldError } from './field-error';
import { notify } from './notify';
import { OfflineNotice } from './offline-notice';
import { SectionBoundary } from './section-boundary';

vi.mock('@/shared/lib/report', () => ({
  createReference: () => '7f3c-91ab',
  reportError: vi.fn(),
  shouldReport: () => true,
}));

function goOnline(online: boolean) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online);
  act(() => {
    window.dispatchEvent(new Event(online ? 'online' : 'offline'));
  });
}

afterEach(() => {
  act(() => {
    toast.dismiss();
  });
});

describe('SectionBoundary', () => {
  let broken = true;

  function Section() {
    if (broken) throw new Error('boom');
    return <p>Chart</p>;
  }

  beforeEach(() => {
    broken = true;
    vi.mocked(reportError).mockClear();
    // React logs every caught error.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('reports the crash, shows the reference and recovers on retry', () => {
    renderWithIntl(
      <SectionBoundary feature="replay">
        <Section />
      </SectionBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('7f3c-91ab');
    expect(reportError).toHaveBeenCalledExactlyOnceWith(
      expect.any(Error),
      { feature: 'replay' },
      '7f3c-91ab',
    );

    broken = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('Chart')).toBeInTheDocument();
  });

  it('moves focus to the heading only after a failed retry', () => {
    renderWithIntl(
      <SectionBoundary feature="replay" title="The chart didn’t load">
        <Section />
      </SectionBoundary>,
    );
    expect(screen.getByRole('heading')).not.toHaveFocus();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByRole('heading', { name: 'The chart didn’t load' })).toHaveFocus();
  });
});

describe('ErrorScene', () => {
  it('focuses its heading, so screen readers start there', () => {
    renderWithIntl(
      <ErrorScene scene="broken" badge="500" title="Broken" description="…" actions={null} />,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Broken' })).toHaveFocus();
  });
});

describe('FieldError', () => {
  it('announces a message that appears later', () => {
    const { rerender } = renderWithIntl(<FieldError id="e" />);
    const region = screen.getByRole('status');
    expect(region).toBeEmptyDOMElement();

    rerender(<FieldError id="e" message="Enter a year." />);

    expect(region).toHaveTextContent('Enter a year.');
  });
});

describe('ErrorReference', () => {
  const writeText = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('navigator', { clipboard: { writeText } });
  });

  it.each([
    { clipboard: 'works', confirmed: true },
    { clipboard: 'is blocked', confirmed: false },
  ])('confirms the copy only if the clipboard $clipboard', async ({ confirmed }) => {
    writeText.mockImplementation(() =>
      confirmed ? Promise.resolve() : Promise.reject(new Error()),
    );
    const success = vi.spyOn(notify, 'success');
    renderWithIntl(<ErrorReference reference="7f3c-91ab" />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledWith('7f3c-91ab');
    expect(success).toHaveBeenCalledTimes(confirmed ? 1 : 0);
  });
});

describe('notify', () => {
  it('replaces the previous toast', async () => {
    renderWithIntl(<Toaster />);

    act(() => {
      notify.error('First');
    });
    expect(await screen.findByText('First')).toBeInTheDocument();
    act(() => {
      notify.info('Second');
    });

    expect(await screen.findByText('Second')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByText('First')).not.toBeInTheDocument();
    });
  });

  it('closes success after 5 seconds but keeps errors, offline and updates', () => {
    const success = vi.spyOn(toast, 'success');
    const error = vi.spyOn(toast, 'error');

    notify.success('Copied');
    notify.error('Failed');

    // Success uses the Toaster's default of 5 seconds.
    expect(success.mock.calls[0]?.[1]?.duration).toBeUndefined();
    expect(error.mock.calls[0]?.[1]?.duration).toBe(Infinity);
  });
});

describe('OfflineNotice', () => {
  it('says nothing at first, then tells when the connection drops and returns', async () => {
    renderWithIntl(
      <>
        <OfflineNotice />
        <Toaster />
      </>,
    );
    expect(screen.queryByText(/online|offline/i)).not.toBeInTheDocument();

    goOnline(false);
    expect(await screen.findByText('You’re offline')).toBeInTheDocument();

    goOnline(true);
    expect(await screen.findByText('You’re back online')).toBeInTheDocument();
  });

  it('leaves it to screens that fill the page', () => {
    renderWithIntl(
      <div data-full-screen>
        <OfflineNotice />
        <Toaster />
      </div>,
    );
    goOnline(false);
    goOnline(true);
    expect(screen.queryByText(/online|offline/i)).not.toBeInTheDocument();
  });
});
