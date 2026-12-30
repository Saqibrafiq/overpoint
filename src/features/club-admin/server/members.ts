import { z } from 'zod';
import { idSchema, roleSchema, type Role } from '@/shared/lib/schemas';
import { expectChange, readRows, type ClubClient } from '@/shared/lib/supabase/club-access';

const memberRow = z
  .object({ user_id: idSchema, email: z.string(), role: roleSchema, joined_at: z.string() })
  .transform(({ user_id: userId, joined_at: joinedAt, ...member }) => ({
    ...member,
    userId,
    joinedAt,
  }));

export type Member = z.infer<typeof memberRow>;

/** Everyone in the club with their email address, which only admins may see. */
export async function readMembers({ supabase, clubId }: ClubClient) {
  return readRows(memberRow, await supabase.rpc('club_members', { club_id: clubId }));
}

const membership = ({ clubId }: ClubClient, userId: string) => ({
  club_id: clubId,
  user_id: userId,
});

export async function changeRole(admin: ClubClient, userId: string, role: Role) {
  expectChange(
    await admin.supabase
      .from('memberships')
      .update({ role })
      .match(membership(admin, userId))
      .select('user_id'),
  );
}

export async function removeMember(admin: ClubClient, userId: string) {
  expectChange(
    await admin.supabase
      .from('memberships')
      .delete()
      .match(membership(admin, userId))
      .select('user_id'),
  );
}
