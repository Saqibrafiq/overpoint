import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithIntl } from '../../../../test/render';
import { club } from '../testing/club';
import type { ClubContextValue } from './club-context';
import { ClubTabs } from './club-tabs';

const router = { refresh: vi.fn(), push: vi.fn() };
vi.mock('next/navigation', async (original) => ({
  ...(await original<typeof import('next/navigation')>()),
  useRouter: () => router,
  usePathname: () => '/en/club/club',
  useParams: () => ({ locale: 'en' }),
}));

function open(tab: string, change: Partial<ClubContextValue['actions']> = {}, isAdmin = true) {
  renderWithIntl(
    <NuqsTestingAdapter searchParams={{ tab }}>
      <ClubTabs {...club} isAdmin={isAdmin} actions={{ ...club.actions, ...change }} />
    </NuqsTestingAdapter>,
  );
}

const succeed = () => vi.fn(() => Promise.resolve({ ok: true, data: undefined } as const));
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const type = (label: string, value: string) =>
  fireEvent.change(within(screen.getByRole('dialog')).getByLabelText(label), { target: { value } });
const expectClosed = () =>
  waitFor(() => {
    expect(screen.queryByRole('dialog')).toBeNull();
  });

beforeEach(() => {
  router.refresh.mockClear();
  router.push.mockClear();
});

describe('players', () => {
  it('are added with what the form holds, as the action expects it', async () => {
    const savePlayer = succeed();
    open('players', { savePlayer });
    click('Add player');
    type('Name', ' Mia  Klein ');
    type('Shirt number', '12');
    type('Batting hand', 'left');
    click('Save');
    expect(await screen.findByText(/Please confirm the age/)).toBeVisible();
    expect(savePlayer).not.toHaveBeenCalled();

    fireEvent.click(screen.getByLabelText('This player is 18 or older'));
    click('Save');
    await expectClosed();
    expect(savePlayer).toHaveBeenCalledExactlyOnceWith('club', null, {
      displayName: 'Mia Klein',
      shirtNumber: 12,
      battingHand: 'left',
      bowlingStyle: null,
      userId: null,
      adultConfirmed: true,
    });
    expect(router.refresh).toHaveBeenCalledOnce();
  });

  it('keep the dialog open and explain when saving fails', async () => {
    const savePlayer = vi.fn(() =>
      Promise.resolve({
        ok: false,
        error: { kind: 'conflict', messageKey: 'memberTaken' },
      } as const),
    );
    open('players', { savePlayer });
    click('Edit Tom Becker');
    click('Save');
    expect(await screen.findByText(/already linked to another player/)).toBeVisible();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('decide about their own name', async () => {
    const saveNameConsent = succeed();
    open('players', { saveNameConsent }, false);
    fireEvent.click(screen.getByRole('switch', { name: 'Show my full name to the public' }));
    await waitFor(() => {
      expect(saveNameConsent).toHaveBeenCalledWith('priya', false);
    });
  });
});

describe('teams', () => {
  it('can be brought back from the archive', async () => {
    const archive = succeed();
    open('teams', { archive });
    expect(screen.queryByText('Sunday XI')).toBeNull();
    click('Archived (1)');
    click('Edit Sunday XI');
    click('Restore');
    await expectClosed();
    expect(archive).toHaveBeenCalledWith('club', { table: 'teams', id: 'old' }, false);
  });

  it('are renamed', async () => {
    const saveTeam = succeed();
    open('teams', { saveTeam });
    click('Edit 2nd XI');
    type('Team name', 'Reserves');
    click('Save');
    await expectClosed();
    expect(saveTeam).toHaveBeenCalledWith('club', 'second', { name: 'Reserves' });
  });
});

describe('members', () => {
  it('get a new role', async () => {
    const saveRole = succeed();
    open('members', { saveRole });
    click('Edit sam@example.com');
    type('Role', 'admin');
    click('Save');
    await expectClosed();
    expect(saveRole).toHaveBeenCalledWith('club', club.members[1]?.userId, 'admin');
  });

  it('go to their account page after leaving', async () => {
    open('members');
    click('Edit priya@example.com');
    click('Leave club');
    await waitFor(() => {
      expect(router.push.mock.lastCall?.[0]).toBe('/en/account');
    });
  });

  it('are invited with a link to copy', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    open('members');
    click('Invite');
    type('Their email', 'new@example.com');
    click('Create link');
    const link = await screen.findByLabelText<HTMLInputElement>('Invitation link');
    await waitFor(() => {
      expect(link).toHaveFocus();
    });
    expect(link.value).toMatch(/\/en\/invitation\?token=a{43}$/);
    click('Copy link');
    expect(writeText).toHaveBeenCalledWith(link.value);
  });

  it('are no longer expected when an invitation is withdrawn', async () => {
    const revokeInvitation = succeed();
    open('members', { revokeInvitation });
    click('Withdraw the invitation for kim@example.com');
    await waitFor(() => {
      expect(revokeInvitation).toHaveBeenCalledWith('club', 'late');
    });
  });
});

describe('settings', () => {
  it('save one ground per line', async () => {
    const saveClub = succeed();
    open('settings', { saveClub });
    fireEvent.change(screen.getByLabelText('Home grounds, one per line'), {
      target: { value: 'Riverside Park\n\n School field ' },
    });
    click('Save');
    await waitFor(() => {
      expect(saveClub).toHaveBeenCalledWith(
        'club',
        expect.objectContaining({ grounds: ['Riverside Park', 'School field'] }),
      );
    });
  });

  it('are for admins only', () => {
    open('settings', {}, false);
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Players', 'Teams']);
    expect(screen.getByRole('tab', { name: 'Players' })).toHaveAttribute('aria-selected', 'true');
  });
});
