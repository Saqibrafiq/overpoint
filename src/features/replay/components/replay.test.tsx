import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { NuqsTestingAdapter, type OnUrlUpdateFunction } from 'nuqs/adapters/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { notify } from '@/shared/ui/feedback/notify';
import type { BallData, MatchFile } from '@/shared/match-data/schema';
import { renderWithIntl } from '../../../../test/render';
import { matchFile, superOverMatch } from '../testing/match';
import { Replay } from './replay';

interface Options {
  match?: MatchFile;
  locale?: 'en' | 'de';
}

function open(ball = '', { match = matchFile(), locale = 'en' }: Options = {}) {
  const onUrlUpdate = vi.fn<OnUrlUpdateFunction>();
  renderWithIntl(
    <NuqsTestingAdapter searchParams={{ ball }} hasMemory onUrlUpdate={onUrlUpdate}>
      <Replay match={match} />
    </NuqsTestingAdapter>,
    locale,
  );
  return { url: () => onUrlUpdate.mock.lastCall?.[0].queryString };
}

const status = () => screen.getByRole('status');
const board = () => within(screen.getByRole('region', { name: 'Scoreboard' }));
const press = (name: string) => {
  fireEvent.click(screen.getByRole('button', { name }));
};

describe('Replay', () => {
  it('starts before the first ball and gives nothing away', () => {
    open();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Lions v Tigers');
    expect(status()).toHaveTextContent('1st innings, before the first ball');
    expect(board().getByText('Yet to bat')).toBeInTheDocument();
    expect(screen.queryByText(/won by/)).not.toBeInTheDocument();
    expect(screen.queryByRole('radiogroup', { name: 'Innings' })).not.toBeInTheDocument();
  });

  it('opens the ball of a link', () => {
    open('2-1.1');
    expect(board().getByText('Need').nextSibling).toHaveTextContent('6');
    expect(status()).toHaveTextContent('1.1: Bela to Gil, 2 runs. 7/1');
  });

  it('moves ball by ball and puts the ball in the URL', async () => {
    const { url } = open();
    press('Next ball');
    expect(status()).toHaveTextContent('0.1: Ezra to Asha, four. 4/0');
    await waitFor(() => {
      expect(url()).toBe('?ball=1-0.1');
    });
    press('Previous ball');
    await waitFor(() => {
      expect(url()).toBe('');
    });
  });

  it('jumps to a ball of the over', () => {
    open('1-1.3');
    fireEvent.click(screen.getByRole('button', { name: '0.3, 1 wide' }));
    expect(status()).toHaveTextContent('0.3: Ezra to Asha, 1 wide. 5/0');
  });

  it('shows the target between the innings and the result at the end', () => {
    open('1-1.3');
    expect(board().getByText('Target').nextSibling).toHaveTextContent('13');
    press('Next ball');
    press('Next ball');
    expect(screen.queryByText('Tigers won by 9 wickets')).not.toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole('slider'), { key: 'End' });
    expect(screen.getByText('Tigers won by 9 wickets')).toBeInTheDocument();
  });

  it('explains a super over', () => {
    open('2-1.3', { match: superOverMatch() });
    expect(screen.getByText('A super over decides the match')).toBeInTheDocument();
    press('Next ball');
    expect(board().getByText('Super over')).toBeInTheDocument();
  });

  it('names the fielders of a run out if they are on record', () => {
    const [innings] = matchFile().innings;
    const runOut = (fielders?: number[]): MatchFile => {
      const dismissals = [{ kind: 'run out' as const, out: 0, ...(fielders && { fielders }) }];
      const balls: BallData[] = [[0, 1, 4, 1, { dismissals }]];
      return matchFile({ innings: innings ? [{ ...innings, balls }] : [] });
    };
    open('1-0.1', { match: runOut([5, 6]) });
    expect(status()).toHaveTextContent('0.1: Ezra to Asha, Asha run out (Finn/Gil), 1 run. 1/1');
    cleanup();
    open('1-0.1', { match: runOut() });
    expect(status()).toHaveTextContent('0.1: Ezra to Asha, Asha run out, 1 run. 1/1');
  });

  it('is translated', () => {
    open('2-0.2', { locale: 'de' });
    expect(status()).toHaveTextContent('0.2: Asha zu Ezra, Ezra c Cara b Asha. 4/1');
  });
});

describe('the scorecard and the overs', () => {
  it('shows who is batting, how others got out, and the totals', () => {
    open('2-0.3');
    expect(screen.getByRole('row', { name: /Ezra ?c Cara b Asha 4 2 1 200/ })).toBeInTheDocument();
    expect(screen.getByText('Extras 0 · Total 5/1 (1.0)')).toBeInTheDocument();

    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Bowling' }));
    expect(screen.getByRole('row', { name: 'Asha 1.0 0 5 1 5.0' })).toBeInTheDocument();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Partnerships' }));
    expect(screen.getByRole('row', { name: 'Ezra, Finn 4 2' })).toBeInTheDocument();
  });

  it('looks back at an earlier innings until the replay changes innings', () => {
    open('2-0.1');
    const [overs] = screen.getAllByRole('radiogroup', { name: 'Innings' });
    if (!overs) throw new Error('No innings switch');
    fireEvent.click(within(overs).getByRole('radio', { name: '1st · LIO' }));
    expect(screen.getByRole('button', { name: '1.1, six' })).toBeInTheDocument();
    press('Next ball');
    expect(screen.getByRole('button', { name: '1.1, six' })).toBeInTheDocument();
  });

  it('shows three overs until asked for more', () => {
    const [innings] = matchFile().innings;
    if (!innings) throw new Error('No innings');
    const legal = innings.balls.filter(([, , , , details]) => !details);
    const balls = [...legal, ...legal].slice(0, 12);
    open('1-3.1', { match: matchFile({ innings: [{ ...innings, maxOvers: 4, balls }] }) });
    expect(screen.queryByRole('heading', { name: 'Over 1' })).not.toBeInTheDocument();
    press('Show all 4 overs');
    expect(screen.getByRole('heading', { name: 'Over 1' })).toBeInTheDocument();
    press('Show fewer overs');
    expect(screen.queryByRole('heading', { name: 'Over 1' })).not.toBeInTheDocument();
  });
});

describe('keyboard shortcuts', () => {
  it('moves by ball and by over', () => {
    open();
    fireEvent.keyDown(document.body, { key: 'ArrowRight', shiftKey: true });
    expect(status()).toHaveTextContent(/^0.3: Ezra to Asha, 1 run. 6\/0/);
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(status()).toHaveTextContent(/^1.1: Finn to Asha, six/);
    fireEvent.keyDown(document.body, { key: 'ArrowLeft', shiftKey: true });
    fireEvent.keyDown(document.body, { key: 'ArrowLeft', shiftKey: true });
    expect(status()).toHaveTextContent('before the first ball');
  });

  it('plays and pauses with the space bar, but leaves buttons and browser shortcuts alone', () => {
    open();
    fireEvent.keyDown(screen.getByRole('button', { name: 'Share' }), { key: ' ' });
    fireEvent.keyDown(document.body, { key: 'ArrowRight', altKey: true });
    fireEvent.keyDown(screen.getByRole('tab', { name: 'Batting' }), { key: 'ArrowRight' });
    fireEvent.keyDown(document.body, { key: 'a' });
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
    expect(status()).toHaveTextContent('before the first ball');

    fireEvent.keyDown(document.body, { key: ' ' });
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument();
    fireEvent.keyDown(document.body, { key: ' ' });
    expect(screen.getByRole('button', { name: 'Play' })).toBeInTheDocument();
  });
});

describe('auto-play', () => {
  afterEach(() => {
    vi.useRealTimers();
  });
  const wait = (milliseconds: number) => {
    act(() => {
      vi.advanceTimersByTime(milliseconds);
    });
  };

  it('plays to the end, announces whole overs only, and starts again', () => {
    vi.useFakeTimers();
    open('1-0.2');
    press('Play');
    expect(status()).toBeEmptyDOMElement();
    wait(1200);
    expect(status()).toBeEmptyDOMElement();
    wait(1200);
    expect(status()).toHaveTextContent('End of over 1: Lions 6/0');
    wait(1200);
    expect(status()).toHaveTextContent('End of over 1: Lions 6/0');
    for (let ball = 0; ball < 8; ball += 1) wait(1200);

    expect(screen.getByText('Tigers won by 9 wickets')).toBeInTheDocument();
    press('Play');
    expect(board().getByText('Yet to bat')).toBeInTheDocument();
  });

  it('keeps playing after a jump and stops where it is paused', () => {
    vi.useFakeTimers();
    open();
    press('Play');
    press('Next ball');
    wait(1200);
    press('Pause');
    wait(5000);
    expect(status()).toHaveTextContent('0.2: Ezra to Asha, no run. 4/0');
  });

  it('can play faster', () => {
    open();
    fireEvent.keyDown(screen.getByRole('button', { name: /Speed: ?1×/ }), { key: 'Enter' });
    fireEvent.click(screen.getByRole('menuitemradio', { name: '4×' }));
    vi.useFakeTimers();
    press('Play');
    wait(300);
    press('Pause');
    expect(status()).toHaveTextContent('0.1');
  });
});

describe('sharing', () => {
  const share = (writeText: (text: string) => Promise<void>) => {
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    press('Share');
  };

  it('copies a link to the ball and says so', async () => {
    const success = vi.spyOn(notify, 'success');
    const writeText = vi.fn(() => Promise.resolve());
    open('2-1.1');
    share(writeText);
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^http.*\?ball=2-1\.1$/));
    await waitFor(() => {
      expect(success).toHaveBeenCalledWith('Link copied', expect.anything());
    });
  });

  it('offers another way if copying is not allowed', async () => {
    const error = vi.spyOn(notify, 'error');
    open();
    share(() => Promise.reject(new Error('denied')));
    await waitFor(() => {
      expect(error).toHaveBeenCalledWith('The link couldn’t be copied', expect.anything());
    });
  });
});
