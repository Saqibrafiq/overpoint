import type { Toss } from '@/domain/events/events';
import { idSchema } from '@/shared/lib/schemas';
import { type ClubClient, expectChange } from '@/shared/lib/supabase/club-access';
import { toDatabaseError } from '@/shared/lib/supabase/errors';
import type { MatchInfo, MatchSetup } from '../schemas';

const toInfoRow = (info: MatchInfo) => ({
  opponent_name: info.opponentName,
  starts_at: info.startsAt,
  ground: info.ground,
  competition: info.competition,
  visibility: info.visibility,
});

/** Creates a match, or changes it before it starts. Match and line-ups are saved together. */
export async function saveMatch(
  { supabase, clubId }: ClubClient,
  id: string | null,
  match: MatchSetup,
) {
  const answer = await supabase
    .rpc('save_match', {
      match_id: id,
      club_id: clubId,
      details: { ...toInfoRow(match), team_id: match.teamId, rules: match.rules },
      home: match.home,
      away: match.away,
    })
    .overrideTypes<unknown>();
  if (answer.error) throw toDatabaseError(answer.error);
  return idSchema.parse(answer.data);
}

async function updateMatch({ supabase, clubId }: ClubClient, id: string, change: object) {
  expectChange(
    await supabase.from('matches').update(change).match({ id, club_id: clubId }).select('id'),
  );
}

/** Corrections that are still possible after the start. */
export async function saveInfo(client: ClubClient, id: string, info: MatchInfo) {
  await updateMatch(client, id, toInfoRow(info));
}

export async function saveToss(client: ClubClient, id: string, toss: Toss) {
  await updateMatch(client, id, { toss });
}

/** Opponents often get their names during the match. Without one, they are a placeholder again. */
export async function renameOpponent(
  { supabase, clubId }: ClubClient,
  id: string,
  name: string | null,
) {
  const answer = await supabase
    .from('match_players')
    .update({ opponent_name: name })
    .match({ id, club_id: clubId, side: 'away' })
    .select('id');
  expectChange(answer);
}
