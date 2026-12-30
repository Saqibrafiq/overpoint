import type { ClubProfile } from '../schemas';
import { expectChange, type AdminClient } from './access';

export async function updateClub({ supabase, clubId }: AdminClient, club: ClubProfile) {
  expectChange(
    await supabase
      .from('clubs')
      .update({
        name: club.name,
        short_name: club.shortName,
        grounds: club.grounds,
        default_language: club.defaultLanguage,
        default_visibility: club.defaultVisibility,
      })
      .eq('id', clubId)
      .select('id'),
  );
}
