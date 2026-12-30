import { z } from 'zod';
import { AppError } from '@/shared/lib/errors';
import { idSchema, visibilitySchema } from '@/shared/lib/schemas';
import { type ClubClient, readRows } from '@/shared/lib/supabase/club-access';

const clubRow = z.object({
  id: idSchema,
  name: z.string(),
  grounds: z.array(z.string()),
  defaultVisibility: visibilitySchema,
  teams: z.array(z.object({ id: idSchema, name: z.string(), archivedAt: z.string().nullable() })),
  players: z.array(
    z.object({
      id: idSchema,
      displayName: z.string(),
      battingHand: z.enum(['right', 'left']).nullable(),
      bowlingStyle: z.string().nullable(),
      archivedAt: z.string().nullable(),
    }),
  ),
});
const clubColumns = `id, name, grounds, defaultVisibility:default_visibility,
  teams(id, name, archivedAt:archived_at),
  players(id, displayName:display_name, battingHand:batting_hand, bowlingStyle:bowling_style,
    archivedAt:archived_at)`;

export type SetupClub = z.infer<typeof clubRow>;

/** The club with everything that matches are made of. */
export async function readClubForMatches({ supabase, clubId }: ClubClient) {
  const answer = await supabase
    .from('clubs')
    .select(clubColumns)
    .eq('id', clubId)
    .order('name', { referencedTable: 'teams' })
    .order('display_name', { referencedTable: 'players' });
  const [club] = readRows(clubRow, answer);
  if (!club) throw new AppError('not-found', 'notFound');
  return club;
}
