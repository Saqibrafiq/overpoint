import { toInitials } from '@/domain/squad/names';
import { AppError } from '@/shared/lib/errors';
import { toDatabaseError } from '@/shared/lib/supabase/errors';
import { signedInClient } from '@/shared/lib/supabase/signed-in';
import type { PlayerProfile } from '../schemas';
import { expectChange, type ClubClient } from '@/shared/lib/supabase/club-access';

type Table = 'teams' | 'players';

const toPlayerRow = (player: PlayerProfile) => ({
  display_name: player.displayName,
  initials: toInitials(player.displayName),
  shirt_number: player.shirtNumber,
  batting_hand: player.battingHand,
  bowling_style: player.bowlingStyle,
  user_id: player.userId,
});

type Row = { name: string } | (ReturnType<typeof toPlayerRow> & { adult_confirmed?: true });

async function insert({ supabase, clubId }: ClubClient, table: Table, row: Row) {
  return supabase
    .from(table)
    .insert({ ...row, club_id: clubId })
    .select('id');
}

async function update(
  { supabase, clubId }: ClubClient,
  { table, id }: { table: Table; id: string },
  row: Row | { archived_at: string | null },
) {
  return supabase.from(table).update(row).match({ id, club_id: clubId }).select('id');
}

export async function addTeam(admin: ClubClient, name: string) {
  expectChange(await insert(admin, 'teams', { name }));
}

export async function renameTeam(admin: ClubClient, id: string, name: string) {
  expectChange(await update(admin, { table: 'teams', id }, { name }));
}

type PlayerAnswer = Awaited<ReturnType<typeof insert>>;

function expectPlayer(answer: PlayerAnswer) {
  // The only unique value that can clash is the member.
  if (answer.error?.code === '23505') throw new AppError('conflict', 'memberTaken');
  expectChange(answer);
}

export async function addPlayer(admin: ClubClient, player: PlayerProfile) {
  expectPlayer(await insert(admin, 'players', { ...toPlayerRow(player), adult_confirmed: true }));
}

export async function updatePlayer(admin: ClubClient, id: string, player: PlayerProfile) {
  expectPlayer(await update(admin, { table: 'players', id }, toPlayerRow(player)));
}

/** Old matches refer to teams and players, so they are archived and never deleted. */
export async function setArchived(
  admin: ClubClient,
  row: { table: Table; id: string },
  isArchived: boolean,
) {
  const archivedAt = isArchived ? new Date().toISOString() : null;
  expectChange(await update(admin, row, { archived_at: archivedAt }));
}

/** For admins, and for the player themselves. The database decides who may (FR-CL-05). */
export async function setNameConsent(playerId: string, consent: boolean) {
  const { supabase } = await signedInClient();
  const { error } = await supabase.rpc('set_name_consent', { player_id: playerId, consent });
  if (error) throw toDatabaseError(error);
}
