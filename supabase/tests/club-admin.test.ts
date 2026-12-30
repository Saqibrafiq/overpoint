import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { readEmail } from '../../test/local-supabase';
import { cookies, useLocalSupabase } from './browser';
import { db } from './database';

vi.mock('next/headers', async () => (await import('./browser')).nextHeaders);

const load = async () => ({
  ...(await import('@/features/club-admin/server/access')),
  ...(await import('@/features/club-admin/server/members')),
  ...(await import('@/features/club-admin/server/invitations')),
  ...(await import('@/features/club-admin/server/read-club')),
  // Last, because some actions are named after the function they call.
  ...(await import('@/features/club-admin/server/actions')),
});

interface Person {
  id: string;
  email: string;
  session: [string, string][];
}

async function signUp(): Promise<Person> {
  const { requestLink, confirmLink } = await import('@/features/auth/server/actions');
  const email = `${randomUUID()}@example.com`;
  cookies.clear();
  await requestLink({ locale: 'en', next: '/en' }, email);
  const { link } = await readEmail(email);
  expect(await confirmLink(link.searchParams.get('token'))).toMatchObject({ ok: true });
  const [user] = await db<{ id: string }[]>`select id from auth.users where email = ${email}`;
  return { id: user?.id ?? '', email, session: [...cookies] };
}

function continueAs(person: Person | null) {
  cookies.clear();
  for (const [name, value] of person?.session ?? []) cookies.set(name, value);
}

let admin: Person;
let guest: Person;
let club: string;
let otherClub: string;

beforeAll(async () => {
  useLocalSupabase();
  admin = await signUp();
  guest = await signUp();
  const clubs = await db<{ id: string }[]>`
    insert into clubs (name, short_name) values ('Action Club', 'AC'), ('Other Club', 'OC') returning id`;
  club = clubs[0]?.id ?? '';
  otherClub = clubs[1]?.id ?? '';
  await db`insert into memberships ${db({ club_id: club, user_id: admin.id, role: 'admin' })}`;
}, 60_000);

afterAll(async () => {
  await db`delete from clubs where id in ${db([club, otherClub])}`;
  await db`delete from auth.users where id in ${db([admin.id, guest.id])}`;
});

const done = { ok: true };
const failed = (kind: string, messageKey: string) => ({ ok: false, error: { kind, messageKey } });
const forbidden = failed('forbidden', 'notAllowed');
const notFound = failed('not-found', 'notFound');

const player = {
  displayName: 'Priya Sharma',
  shirtNumber: 7,
  battingHand: 'left',
  bowlingStyle: '',
  userId: null,
  adultConfirmed: true,
};

const profile = {
  name: ' Action  Cricket Club ',
  shortName: 'ACC',
  grounds: ['Main ground'],
  defaultLanguage: 'de',
  defaultVisibility: 'public',
};

const idIn = async (table: 'teams' | 'players', name: string) => {
  const column = table === 'teams' ? 'name' : 'display_name';
  const [row] = await db<{ id: string }[]>`
    select id from ${db(table)} where club_id = ${club} and ${db(column)} = ${name}`;
  return row?.id ?? '';
};

describe('admins', () => {
  it('change the club profile', async () => {
    const { saveClub } = await load();
    continueAs(admin);
    expect(await saveClub(club, profile)).toMatchObject(done);
    const [row] = await db`select name, grounds, default_language from clubs where id = ${club}`;
    expect(row).toEqual({
      name: 'Action Cricket Club',
      grounds: ['Main ground'],
      default_language: 'de',
    });
  });

  it('add, rename and archive teams', async () => {
    const { saveTeam, archive } = await load();
    continueAs(admin);
    expect(await saveTeam(club, null, { name: '1st XI' })).toMatchObject(done);
    const id = await idIn('teams', '1st XI');
    expect(await saveTeam(club, id, { name: '2nd XI' })).toMatchObject(done);

    const isArchived = async () =>
      (await db`select archived_at from teams where id = ${id} and name = '2nd XI'`)[0]
        ?.archived_at !== null;
    expect(await archive(club, { table: 'teams', id }, true)).toMatchObject(done);
    expect(await isArchived()).toBe(true);
    expect(await archive(club, { table: 'teams', id }, false)).toMatchObject(done);
    expect(await isArchived()).toBe(false);
    expect(await saveTeam(club, randomUUID(), { name: 'Ghosts' })).toEqual(notFound);
  });

  it('add and change players, whose names stay private at first', async () => {
    const { savePlayer, saveNameConsent } = await load();
    continueAs(admin);
    expect(await savePlayer(club, null, player)).toMatchObject(done);
    const id = await idIn('players', 'Priya Sharma');
    const read = async () =>
      (
        await db`select initials, bowling_style, public_name_consent as consent from players where id = ${id}`
      )[0];
    expect(await read()).toEqual({ initials: 'PS', bowling_style: null, consent: false });

    const married = { ...player, displayName: 'Priya Sharma Weber', bowlingStyle: 'Off spin' };
    expect(await savePlayer(club, id, married)).toMatchObject(done);
    expect(await saveNameConsent(id, true)).toMatchObject(done);
    expect(await read()).toEqual({ initials: 'PSW', bowling_style: 'Off spin', consent: true });
  });

  it('add adults only', async () => {
    const { savePlayer } = await load();
    continueAs(admin);
    expect(await savePlayer(club, null, { ...player, adultConfirmed: false })).toEqual(
      failed('validation', 'validation'),
    );
  });

  it('link a member to one player only', async () => {
    const { savePlayer } = await load();
    continueAs(admin);
    const linked = { ...player, userId: admin.id };
    expect(await savePlayer(club, null, { ...linked, displayName: 'One' })).toMatchObject(done);
    expect(await savePlayer(club, null, { ...linked, displayName: 'Two' })).toEqual(
      failed('conflict', 'memberTaken'),
    );
    expect(await savePlayer(club, null, { ...player, userId: guest.id })).toEqual(
      failed('validation', 'validation'),
    );
  });
});

describe('invitations', () => {
  it('replace an earlier one, and bring in a member whose role can change', async () => {
    const actions = await load();
    continueAs(admin);
    const invitation = { email: ` ${guest.email.toUpperCase()}`, role: 'member' };
    const first = await actions.invite(club, invitation);
    const second = await actions.invite(club, { ...invitation, role: 'scorer' });
    if (!first.ok || !second.ok) throw new Error('The invitation was not created');
    const open = await actions.readInvitations(await actions.adminClient(club));
    expect(open).toMatchObject([{ email: guest.email, role: 'scorer' }]);

    continueAs(null);
    expect(await actions.readOffer(second.data)).toEqual({
      clubName: 'Action Cricket Club',
      role: 'scorer',
      isForMe: false,
      isSignedIn: false,
    });
    expect(await actions.acceptInvitation(second.data)).toEqual(
      failed('unauthorized', 'signInFirst'),
    );

    continueAs(guest);
    const over = failed('not-found', 'invitationExpired');
    expect(await actions.acceptInvitation(first.data)).toEqual(over);
    await expect(actions.readOffer(first.data)).rejects.toMatchObject(over.error);
    expect(await actions.acceptInvitation(second.data)).toEqual({ ok: true, data: club });
    expect(await actions.saveClub(club, profile)).toEqual(forbidden);
    expect(await actions.readMyClubs()).toMatchObject([{ role: 'scorer', club: { id: club } }]);
    // Email addresses are for admins only.
    const seen = await actions.readClub(club);
    expect(seen).toMatchObject({ isAdmin: false, members: [], invitations: [] });
    expect(seen?.club.players.length).toBeGreaterThan(0);

    continueAs(admin);
    expect(await actions.invite(club, invitation)).toEqual(failed('conflict', 'alreadyMember'));
    expect(await actions.saveRole(club, guest.id, 'admin')).toMatchObject(done);
    const members = await actions.readMembers(await actions.adminClient(club));
    expect(members.map(({ email, role }) => [email, role]).sort()).toEqual(
      [admin, guest].map(({ email }) => [email, 'admin']).sort(),
    );
    expect(await actions.removeMember(club, guest.id)).toMatchObject(done);
    expect(await actions.removeMember(club, guest.id)).toEqual(notFound);
    expect(await actions.removeMember(club, admin.id)).toEqual(failed('conflict', 'lastAdmin'));
  });

  it('can be withdrawn once, and are only for the invited address', async () => {
    const { invite, revokeInvitation, readInvitations, adminClient, acceptInvitation } =
      await load();
    continueAs(admin);
    const sent = await invite(club, { email: 'someone@example.com', role: 'member' });
    if (!sent.ok) throw new Error('The invitation was not created');

    continueAs(guest);
    expect(await acceptInvitation(sent.data)).toEqual(failed('forbidden', 'otherAddress'));

    continueAs(admin);
    const [open] = await readInvitations(await adminClient(club));
    expect(await revokeInvitation(club, open?.id ?? '')).toMatchObject(done);
    expect(await revokeInvitation(club, open?.id ?? '')).toEqual(notFound);
  });
});

describe('everyone else', () => {
  it('does not see the club', async () => {
    const { readClub } = await load();
    continueAs(guest);
    expect(await readClub(club)).toBeNull();
    continueAs(admin);
    expect(await readClub(club)).toMatchObject({ isAdmin: true, club: { id: club } });
  });

  const id = randomUUID();
  type Actions = Awaited<ReturnType<typeof load>>;
  const adminActions: [string, (actions: Actions, clubId: string) => Promise<unknown>][] = [
    ['saveClub', (actions, clubId) => actions.saveClub(clubId, profile)],
    ['saveTeam', (actions, clubId) => actions.saveTeam(clubId, null, { name: 'Mine' })],
    ['savePlayer', (actions, clubId) => actions.savePlayer(clubId, null, player)],
    ['archive', (actions, clubId) => actions.archive(clubId, { table: 'teams', id }, true)],
    ['saveRole', (actions, clubId) => actions.saveRole(clubId, id, 'admin')],
    ['removeMember', (actions, clubId) => actions.removeMember(clubId, id)],
    ['invite', (actions, clubId) => actions.invite(clubId, { email: 'a@b.com', role: 'admin' })],
    ['revokeInvitation', (actions, clubId) => actions.revokeInvitation(clubId, id)],
  ];

  it.each(adminActions)('cannot use %s', async (_, act) => {
    const actions = await load();
    continueAs(null);
    expect(await act(actions, club)).toEqual(failed('unauthorized', 'signInFirst'));
    // An admin, but of a different club.
    continueAs(admin);
    expect(await act(actions, otherClub)).toEqual(forbidden);
    expect(await act(actions, 'no-id')).toEqual(failed('validation', 'validation'));
  });

  it('cannot decide about the name of a player', async () => {
    const { saveNameConsent } = await load();
    continueAs(guest);
    expect(await saveNameConsent(await idIn('players', 'One'), true)).toEqual(forbidden);
  });
});
