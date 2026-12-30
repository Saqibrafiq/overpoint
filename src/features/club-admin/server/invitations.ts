import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { AppError } from '@/shared/lib/errors';
import { toDatabaseError } from '@/shared/lib/supabase/errors';
import { createClient } from '@/shared/lib/supabase/server';
import { signedInClient } from '@/shared/lib/supabase/signed-in';
import { idSchema, roleSchema } from '@/shared/lib/schemas';
import type { Invitation } from '../schemas';
import { expectChange, readRows, type ClubClient } from '@/shared/lib/supabase/club-access';
import { readMembers } from './members';

async function revokeWhere({ supabase, clubId }: ClubClient, filter: Record<string, string>) {
  return supabase
    .from('invitations')
    .update({ revoked_at: new Date().toISOString() })
    .match({ ...filter, club_id: clubId })
    .is('accepted_at', null)
    .is('revoked_at', null)
    .select('id');
}

/**
 * Invites someone and returns the token for their link. It can't be read again, because only its
 * hash is stored. A second invitation to the same address replaces the first.
 */
export async function createInvitation(admin: ClubClient, { email, role }: Invitation) {
  const members = await readMembers(admin);
  if (members.some((member) => member.email === email)) {
    throw new AppError('conflict', 'alreadyMember');
  }
  readRows(z.unknown(), await revokeWhere(admin, { email }));

  const token = randomBytes(32).toString('base64url');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  expectChange(
    await admin.supabase
      .from('invitations')
      .insert({ club_id: admin.clubId, email, role, token_hash: tokenHash })
      .select('id'),
  );
  return token;
}

export async function revokeInvitation(admin: ClubClient, id: string) {
  expectChange(await revokeWhere(admin, { id }));
}

const invitationRow = z
  .object({ id: idSchema, email: z.string(), role: roleSchema, expiresAt: z.string() })
  .transform((row) => ({ ...row, isExpired: Date.parse(row.expiresAt) <= Date.now() }));

export type OpenInvitation = z.infer<typeof invitationRow>;

/** Open invitations, expired ones included, so that an admin can send them again. */
export async function readInvitations({ supabase, clubId }: ClubClient) {
  const answer = await supabase
    .from('invitations')
    .select('id, email, role, expiresAt:expires_at')
    .eq('club_id', clubId)
    .is('accepted_at', null)
    .is('revoked_at', null)
    .order('created_at');
  return readRows(invitationRow, answer);
}

const offerRow = z
  .object({ club_name: z.string(), role: roleSchema, is_for_me: z.boolean() })
  .transform(({ club_name: clubName, role, is_for_me: isForMe }) => ({ clubName, role, isForMe }));

/** What the link offers, for the page that asks to accept it. Works before signing in. */
export async function readOffer(token: string) {
  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  const [offer] = readRows(offerRow, await supabase.rpc('read_invitation', { token }));
  if (!offer) throw new AppError('not-found', 'invitationExpired');
  return { ...offer, isSignedIn: Boolean(session) };
}

/** Joins the club and returns its id. */
export async function acceptInvitation(token: string) {
  const { supabase } = await signedInClient();
  const answer = await supabase.rpc('accept_invitation', { token }).overrideTypes<unknown>();
  if (answer.error) throw toDatabaseError(answer.error);
  return idSchema.parse(answer.data);
}
