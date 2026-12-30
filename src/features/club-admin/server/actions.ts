'use server';

import { z } from 'zod';
import { toActionResult } from '@/shared/lib/action-result';
import { idSchema, roleSchema } from '@/shared/lib/schemas';
import {
  clubSchema,
  invitationSchema,
  invitationTokenSchema,
  newPlayerSchema,
  playerSchema,
  teamSchema,
} from '../schemas';
import { clubClient, parseInput, type ClubClient } from '@/shared/lib/supabase/club-access';
import * as clubs from './club';
import * as invitations from './invitations';
import * as members from './members';
import * as squad from './squad';

const run = <Data>(action: () => Promise<Data>) => toActionResult('club-admin', action);

const runAsAdmin = <Data>(clubId: unknown, action: (admin: ClubClient) => Promise<Data>) =>
  run(async () => action(await clubClient(clubId, 'admin')));

export async function saveClub(clubId: string, club: unknown) {
  return runAsAdmin(clubId, (admin) => clubs.updateClub(admin, parseInput(clubSchema, club)));
}

/** Adds a team, or renames it when it has an id. */
export async function saveTeam(clubId: string, id: string | null, team: unknown) {
  return runAsAdmin(clubId, (admin) => {
    const { name } = parseInput(teamSchema, team);
    return id === null
      ? squad.addTeam(admin, name)
      : squad.renameTeam(admin, parseInput(idSchema, id), name);
  });
}

/** Adds a player, or updates them when they have an id. */
export async function savePlayer(clubId: string, id: string | null, player: unknown) {
  return runAsAdmin(clubId, (admin) =>
    id === null
      ? squad.addPlayer(admin, parseInput(newPlayerSchema, player))
      : squad.updatePlayer(admin, parseInput(idSchema, id), parseInput(playerSchema, player)),
  );
}

const archivableSchema = z.object({ table: z.enum(['teams', 'players']), id: idSchema });

export async function archive(
  clubId: string,
  row: z.infer<typeof archivableSchema>,
  isArchived: boolean,
) {
  return runAsAdmin(clubId, (admin) =>
    squad.setArchived(
      admin,
      parseInput(archivableSchema, row),
      parseInput(z.boolean(), isArchived),
    ),
  );
}

/** Also for players who decide about their own name, so it doesn't ask for an admin. */
export async function saveNameConsent(playerId: string, consent: boolean) {
  return run(() =>
    squad.setNameConsent(parseInput(idSchema, playerId), parseInput(z.boolean(), consent)),
  );
}

export async function saveRole(clubId: string, userId: string, role: unknown) {
  return runAsAdmin(clubId, (admin) =>
    members.changeRole(admin, parseInput(idSchema, userId), parseInput(roleSchema, role)),
  );
}

export async function removeMember(clubId: string, userId: string) {
  return runAsAdmin(clubId, (admin) => members.removeMember(admin, parseInput(idSchema, userId)));
}

/** Returns the token for the link. */
export async function invite(clubId: string, invitation: unknown) {
  return runAsAdmin(clubId, (admin) =>
    invitations.createInvitation(admin, parseInput(invitationSchema, invitation)),
  );
}

export async function revokeInvitation(clubId: string, id: string) {
  return runAsAdmin(clubId, (admin) =>
    invitations.revokeInvitation(admin, parseInput(idSchema, id)),
  );
}

/** Returns the id of the club that the user has joined. */
export async function acceptInvitation(token: string) {
  return run(() => invitations.acceptInvitation(parseInput(invitationTokenSchema, token)));
}
