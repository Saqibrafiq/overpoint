import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import type { Toss } from '@/domain/events/events';
import type { ClubRules } from '@/domain/match/club-rules';
import { clubs, players, teams, visibility } from './clubs';

export const matchStatus = pgEnum('match_status', ['scheduled', 'live', 'completed', 'abandoned']);
export const side = pgEnum('side', ['home', 'away']);

/** The club's own team is always the home side, wherever the match is played. */
export const matches = pgTable(
  'matches',
  {
    id: uuid().primaryKey().defaultRandom(),
    clubId: uuid()
      .notNull()
      .references(() => clubs.id),
    teamId: uuid().notNull(),
    opponentName: text().notNull(),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    ground: text(),
    competition: text(),
    visibility: visibility().notNull(),
    rules: jsonb().$type<ClubRules>().notNull(),
    toss: jsonb().$type<Toss>(),
    status: matchStatus().notNull().default('scheduled'),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('matches_id_club_id_unique').on(table.id, table.clubId),
    foreignKey({
      name: 'matches_team_of_same_club',
      columns: [table.teamId, table.clubId],
      foreignColumns: [teams.id, teams.clubId],
    }),
    index('matches_club_id_starts_at_index').on(table.clubId, table.startsAt),
    check('matches_opponent_name_length', sql`char_length(${table.opponentName}) between 1 and 80`),
    check('matches_ground_length', sql`char_length(${table.ground}) <= 80`),
    check('matches_competition_length', sql`char_length(${table.competition}) <= 80`),
  ],
);

/**
 * Everyone who takes part in a match. Events refer to these ids, which say nothing about the
 * person and are different in every match.
 */
export const matchPlayers = pgTable(
  'match_players',
  {
    id: uuid().primaryKey().defaultRandom(),
    matchId: uuid().notNull(),
    clubId: uuid().notNull(),
    side: side().notNull(),
    /** Set for the club's own players. */
    playerId: uuid(),
    /** Set for the opposition, unless the scorer kept the placeholder. */
    opponentName: text(),
    position: smallint().notNull(),
  },
  (table) => [
    foreignKey({
      name: 'match_players_match_of_same_club',
      columns: [table.matchId, table.clubId],
      foreignColumns: [matches.id, matches.clubId],
    }),
    foreignKey({
      name: 'match_players_player_of_same_club',
      columns: [table.playerId, table.clubId],
      foreignColumns: [players.id, players.clubId],
    }),
    unique('match_players_position_unique').on(table.matchId, table.side, table.position),
    unique('match_players_player_unique').on(table.matchId, table.playerId),
    index('match_players_player_id_index').on(table.playerId),
    check(
      'match_players_side_fits',
      sql`case ${table.side}
        when 'home' then ${table.playerId} is not null and ${table.opponentName} is null
        else ${table.playerId} is null
      end`,
    ),
    check('match_players_position_range', sql`${table.position} between 1 and 30`),
    check(
      'match_players_opponent_name_length',
      sql`char_length(${table.opponentName}) between 1 and 80`,
    ),
  ],
);
