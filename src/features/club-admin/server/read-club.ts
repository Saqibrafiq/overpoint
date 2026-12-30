import { z } from 'zod';
import { signedInClient } from '@/shared/lib/supabase/signed-in';
import { idSchema, roleSchema } from '@/shared/lib/schemas';
import { clubSchema, playerSchema } from '../schemas';
import { readRows } from '@/shared/lib/supabase/club-access';
import { readInvitations, type OpenInvitation } from './invitations';
import { readMembers, type Member } from './members';

const teamRow = z.object({ id: idSchema, name: z.string(), archivedAt: z.string().nullable() });
const playerRow = playerSchema.extend({
  id: idSchema,
  initials: z.string(),
  publicNameConsent: z.boolean(),
  archivedAt: z.string().nullable(),
});
const clubRow = clubSchema.extend({
  id: idSchema,
  teams: z.array(teamRow),
  players: z.array(playerRow),
});

const teamColumns = 'id, name, archivedAt:archived_at';
const playerColumns = `id, initials, displayName:display_name, shirtNumber:shirt_number,
  battingHand:batting_hand, bowlingStyle:bowling_style, userId:user_id,
  publicNameConsent:public_name_consent, archivedAt:archived_at`;
const clubColumns = `id, name, shortName:short_name, grounds, defaultLanguage:default_language,
  defaultVisibility:default_visibility, teams(${teamColumns}), players(${playerColumns})`;

export type Team = z.infer<typeof teamRow>;
export type Player = z.infer<typeof playerRow>;
type Club = z.infer<typeof clubRow>;

const myClubRow = z.object({
  role: roleSchema,
  club: z.object({ id: idSchema, name: z.string() }),
});

/** The clubs of the signed-in user, with their role in each. */
export async function readMyClubs() {
  const { supabase, userId } = await signedInClient();
  const answer = await supabase
    .from('memberships')
    .select('role, club:clubs(id, name)')
    .eq('user_id', userId)
    .order('joined_at');
  return readRows(myClubRow, answer);
}

export interface ClubData {
  club: Club;
  userId: string;
  isAdmin: boolean;
  /** Only admins see these two. */
  members: Member[];
  invitations: OpenInvitation[];
}

/** Everything on the club page, or null for people outside the club. */
export async function readClub(clubId: string): Promise<ClubData | null> {
  const { supabase, userId } = await signedInClient();
  const [clubs, roles] = await Promise.all([
    supabase
      .from('clubs')
      .select(clubColumns)
      .eq('id', clubId)
      .order('name', { referencedTable: 'teams' })
      .order('display_name', { referencedTable: 'players' }),
    supabase.from('memberships').select('role').match({ club_id: clubId, user_id: userId }),
  ]);
  const [club] = readRows(clubRow, clubs);
  const [membership] = readRows(z.object({ role: roleSchema }), roles);
  if (!club || !membership) return null;

  const isAdmin = membership.role === 'admin';
  const admin = { supabase, clubId, role: membership.role };
  const [members, invitations] = isAdmin
    ? await Promise.all([readMembers(admin), readInvitations(admin)])
    : [[], []];
  return { club, userId, isAdmin, members, invitations };
}
