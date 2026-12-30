import { createHash, randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { as, conflict, denied, withClubs, type Sql } from './database';
import type { Club } from './fixture';

const emailOf = (user: string) => `${user}@example.com`;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');
const notOpen = { code: 'PT404', hint: 'invitation' };
const otherAddress = { code: 'PT403', hint: 'other-address' };

async function invite(sql: Sql, club: Club, invitation: { user: string; role?: string }) {
  const token = randomUUID();
  const { user, role = 'scorer' } = invitation;
  await sql`insert into invitations ${sql({ club_id: club.id, email: emailOf(user), role, token_hash: hash(token) })}`;
  return token;
}

const accept = (sql: Sql, user: string | null, token: string) =>
  as(sql, user, (api) => api`select accept_invitation(${token}) as club`);

const look = (sql: Sql, user: string | null, token: string) =>
  as(sql, user, (api) => api`select * from read_invitation(${token})`);

const roleOf = async (sql: Sql, club: Club, user: string) => {
  const [row] = await sql<{ role: string }[]>`
    select role from memberships where club_id = ${club.id} and user_id = ${user}`;
  return row?.role;
};

describe('an invitation', () => {
  it(
    'lets the invited person join once, with the role of the invitation',
    withClubs(async (sql, { ours, outsider }) => {
      const token = await invite(sql, ours, { user: outsider });
      expect([...(await accept(sql, outsider, token))]).toEqual([{ club: ours.id }]);
      expect(await roleOf(sql, ours, outsider)).toBe('scorer');

      // The answer got lost, so the browser asks again.
      expect([...(await accept(sql, outsider, token))]).toEqual([{ club: ours.id }]);

      await sql`delete from memberships where user_id = ${outsider}`;
      await expect(accept(sql, outsider, token)).rejects.toMatchObject(notOpen);
      expect(await roleOf(sql, ours, outsider)).toBeUndefined();
    }),
  );

  it(
    'is only for the invited address',
    withClubs(async (sql, { ours, theirs, outsider }) => {
      const token = await invite(sql, ours, { user: outsider });
      await expect(accept(sql, theirs.users.admin, token)).rejects.toMatchObject(otherAddress);
      await expect(accept(sql, null, token)).rejects.toMatchObject(denied);
      await expect(accept(sql, outsider, randomUUID())).rejects.toMatchObject(notOpen);
      expect(await roleOf(sql, ours, outsider)).toBeUndefined();
    }),
  );

  it(
    'does not change the role of someone who is already in the club',
    withClubs(async (sql, { ours }) => {
      const token = await invite(sql, ours, { user: ours.users.admin, role: 'member' });
      await accept(sql, ours.users.admin, token);
      expect(await roleOf(sql, ours, ours.users.admin)).toBe('admin');
    }),
  );

  it.each(['expires_at = now()', 'revoked_at = now()'])('is over when %s', (change) =>
    withClubs(async (sql, { ours, outsider }) => {
      const token = await invite(sql, ours, { user: outsider });
      await sql.unsafe(`update invitations set ${change}`);
      await expect(accept(sql, outsider, token)).rejects.toMatchObject(notOpen);
      expect((await look(sql, outsider, token)).count).toBe(0);
    })(),
  );

  it(
    'says what it offers to anyone with the link, but not who was invited',
    withClubs(async (sql, { ours, outsider }) => {
      const token = await invite(sql, ours, { user: outsider });
      const offer = { club_name: 'Our Club', role: 'scorer' };
      expect([...(await look(sql, null, token))]).toEqual([{ ...offer, is_for_me: false }]);
      expect([...(await look(sql, outsider, token))]).toEqual([{ ...offer, is_for_me: true }]);
      expect((await look(sql, null, randomUUID())).count).toBe(0);
    }),
  );
});

describe('the list of members', () => {
  it(
    'is only for admins of the club',
    withClubs(async (sql, { ours, theirs, outsider }) => {
      const list = (viewer: string | null) =>
        as(sql, viewer, (api) => api`select user_id, email from club_members(${ours.id})`);
      const members = await list(ours.users.admin);
      expect(members.map((member) => member.user_id as string).sort()).toEqual(
        Object.values(ours.users).sort(),
      );
      expect(members[0]?.email).toBe(emailOf(ours.users.admin));
      for (const viewer of [ours.users.scorer, ours.users.member, theirs.users.admin, outsider]) {
        expect((await list(viewer)).count).toBe(0);
      }
      await expect(list(null)).rejects.toMatchObject(denied);
    }),
  );
});

describe('a new club', () => {
  const create = (sql: Sql, admin: string) =>
    sql<
      { path: string }[]
    >`select private.create_club('New Club', 'NEW', ${` ${admin.toUpperCase()} `}) as path`;

  it(
    'is created by the product owner, with an invitation for its first admin',
    withClubs(async (sql, { outsider }) => {
      const [created] = await create(sql, emailOf(outsider));
      const token = new URL(created?.path ?? '', 'http://localhost').searchParams.get('token');
      await accept(sql, outsider, token ?? '');
      const leave = as(
        sql,
        outsider,
        (api) => api`delete from memberships where user_id = ${outsider}`,
      );
      await expect(leave).rejects.toMatchObject(conflict('last-admin'));
    }),
  );

  it(
    'cannot be created by anyone else',
    withClubs(async (sql, { ours }) => {
      for (const viewer of [ours.users.admin, null]) {
        await expect(as(sql, viewer, (api) => create(api, 'a@b.c'))).rejects.toMatchObject(denied);
      }
    }),
  );
});
