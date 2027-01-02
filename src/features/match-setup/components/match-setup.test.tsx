import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clubRulePresets } from '@/domain/match/club-rules';
import { renderWithIntl } from '../../../../test/render';
import { draft, matches, setup } from '../testing/setup';
import { MatchesList } from './matches-list';
import { SetupSteps } from './setup-steps';

const router = { refresh: vi.fn(), push: vi.fn(), replace: vi.fn() };
vi.mock('next/navigation', async (original) => ({
  ...(await original<typeof import('next/navigation')>()),
  useRouter: () => router,
  usePathname: () => '/en/club/club/matches',
  useParams: () => ({ locale: 'en' }),
}));

const saveMatch = vi.fn(setup.actions.saveMatch);
const saveToss = vi.fn(setup.actions.saveToss);

beforeEach(() => {
  vi.clearAllMocks();
  window.scrollTo = vi.fn();
});

function open(step: string, props: Partial<Parameters<typeof SetupSteps>[0]> = {}) {
  renderWithIntl(
    <NuqsTestingAdapter searchParams={step ? { step } : {}} hasMemory>
      <SetupSteps
        {...setup}
        actions={{ saveMatch, saveToss }}
        initialDraft={draft}
        toss={null}
        {...props}
      />
    </NuqsTestingAdapter>,
  );
}

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const saved = () => saveMatch.mock.calls[0]?.[2] as Record<string, unknown> | undefined;

describe('the list of matches', () => {
  const show = (canEdit: boolean) => {
    renderWithIntl(
      <NuqsTestingAdapter hasMemory>
        <MatchesList club={setup.club} matches={matches} canEdit={canEdit} />
      </NuqsTestingAdapter>,
    );
  };

  it('says what is missing and leads scorers there', () => {
    show(true);
    const upcoming = within(screen.getByRole('region', { name: /Upcoming/ }));
    const [first, second] = upcoming.getAllByRole('link');
    expect(first).toHaveAccessibleName('Open: match against Westcliff Hawks');
    expect(second).toHaveAccessibleName('Finish setup: match against Lakeside Ravens');
    expect(upcoming.getByText('Players missing')).toBeVisible();
    expect(upcoming.getByText('Away · Clifftop Park')).toBeVisible();
  });

  it('shows one group at a time, and members only look', () => {
    show(false);
    expect(screen.queryByRole('link', { name: /match/i })).toBeNull();
    click('Live');
    expect(screen.getByText('Northgate Foxes')).toBeVisible();
    expect(screen.queryByText('Westcliff Hawks')).toBeNull();
  });
});

describe('details', () => {
  it('are checked before anything is saved', async () => {
    open('', {
      matchId: null,
      initialDraft: { ...draft, details: { ...draft.details, date: '' } },
    });
    type('Opponent', ' ');
    click('Next: rules');
    expect(await screen.findByText('Choose a date.')).toBeVisible();
    expect(screen.getByText(/Enter the name of the other team/)).toBeVisible();
    expect(saveMatch).not.toHaveBeenCalled();
  });

  it('create the match and go on with its rules', async () => {
    open('', { matchId: null });
    type('Opponent', 'Comets');
    fireEvent.click(screen.getByRole('radio', { name: /Members/ }));
    click('Next: rules');
    await waitFor(() => {
      expect(router.replace).toHaveBeenCalledWith('/en/club/club/matches/match?step=rules');
    });
    expect(saveMatch).toHaveBeenCalledWith('club', null, expect.anything());
    expect(saved()).toMatchObject({ opponentName: 'Comets', visibility: 'members' });
  });
});

describe('rules', () => {
  it('start from a preset and can be changed', async () => {
    open('rules');
    expect(screen.getByRole('radio', { name: 'T20' })).toBeChecked();
    fireEvent.click(screen.getByRole('radio', { name: '40 overs' }));
    click('Overs per side: less');
    click('Players per side: more');
    click('Runs for a wide: more');
    fireEvent.click(screen.getByRole('switch', { name: 'Free hit' }));
    expect(screen.getByRole('radio', { name: 'Custom' })).toBeChecked();
    expect(screen.getByText('No free hits')).toBeVisible();
    click('Next: players');
    expect(await screen.findByText('Our players: 11 of 11')).toBeVisible();
    expect(saved()?.rules).toEqual({
      ...clubRulePresets.overs40,
      oversPerInnings: 39,
      wideRuns: 2,
      freeHit: false,
    });
  });

  it('stay on the page with a reason when saving fails', async () => {
    saveMatch.mockResolvedValueOnce({
      ok: false,
      error: { kind: 'network', messageKey: 'network' },
    });
    open('rules');
    fireEvent.click(screen.getByRole('switch', { name: 'Free hit' }));
    click('Next: players');
    expect(await screen.findByText(/We couldn’t reach the server/)).toBeVisible();
    expect(screen.getByRole('switch', { name: 'Free hit' })).not.toBeChecked();
  });
});

describe('players', () => {
  it('bat in the order in which they are picked, until the team is full', async () => {
    open('players');
    expect(screen.getByRole('checkbox', { name: /G\. Varga/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: /A\. Novak/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /G\. Varga/ }));
    click('Next: toss');
    expect(await screen.findByText('Who won the toss?')).toBeVisible();
    const home = saved()?.home as string[];
    expect(home).toHaveLength(11);
    expect(home[0]).toBe('player-2');
    expect(home.at(-1)).toBe('player-12');
  });

  it('of the opposition can be typed, pasted or left open', () => {
    open('players');
    const first = screen.getByLabelText('Opposition player 1');
    first.focus();
    fireEvent.keyDown(first, { key: 'Enter' });
    expect(screen.getByLabelText('Opposition player 2')).toHaveFocus();
    type('Opposition player 4', 'I. Rowe');
    expect(screen.getByText('Northgate Foxes: 4 of 11')).toBeVisible();

    fireEvent.click(screen.getByRole('radio', { name: 'Opposition 1…11' }));
    expect(screen.getByText('Northgate Foxes: 0 of 11')).toBeVisible();
    fireEvent.click(screen.getByRole('radio', { name: 'Type names' }));
    expect(screen.getByText('Northgate Foxes: 4 of 11')).toBeVisible();

    fireEvent.click(screen.getByRole('radio', { name: 'Paste a list' }));
    type('Names, one per line', '1. Kim\n2. Lou');
    click('Use 2 names');
    expect(screen.getByLabelText('Opposition player 2')).toHaveValue('Lou');
  });
});

describe('the toss', () => {
  it('is where a match with all players opens, and is saved with both answers', async () => {
    open('');
    click('Start scoring');
    expect(await screen.findByText(/Choose who won the toss and/)).toBeVisible();
    fireEvent.click(screen.getByRole('radio', { name: 'Northgate Foxes' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Bowl' }));
    expect(
      screen.getByText(/Northgate Foxes won the toss and chose to bowl. Harbourside Kestrels bat/),
    ).toBeVisible();
    click('Start scoring');
    await waitFor(() => {
      expect(router.push).toHaveBeenCalledWith('/en/club/club/matches/match/score');
    });
    expect(saveToss).toHaveBeenCalledWith('club', 'match', { winner: 'away', decision: 'bowl' });
  });

  it('moves the focus to the title when going back', async () => {
    open('toss');
    click(/^Rules/);
    await waitFor(() => {
      expect(screen.getByRole('heading', { level: 1, name: 'New match' })).toHaveFocus();
    });
  });
});
