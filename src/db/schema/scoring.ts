import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { authUsers } from 'drizzle-orm/supabase';
import type { EventPayloads, MatchEventType } from '@/domain/events/events';
import { language } from './clubs';
import { matches } from './matches';

/** What happened in a match, and the only source of its score. Append-only (DR-01). */
export const matchEvents = pgTable(
  'match_events',
  {
    /** A ULID made on the scorer's device, so sending an event twice can't store it twice. */
    id: text().primaryKey(),
    matchId: uuid()
      .notNull()
      .references(() => matches.id),
    sequence: integer().notNull(),
    type: text().$type<MatchEventType>().notNull(),
    version: smallint().notNull(),
    payload: jsonb().$type<EventPayloads[MatchEventType]>().notNull(),
    /** Empty when the scorer deleted their account. */
    createdBy: uuid()
      .default(sql`auth.uid()`)
      .references(() => authUsers.id, { onDelete: 'set null' }),
    deviceId: text().notNull(),
    clientCreatedAt: timestamp({ withTimezone: true }).notNull(),
    receivedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('match_events_match_id_sequence_unique').on(table.matchId, table.sequence),
    index('match_events_created_by_index').on(table.createdBy),
    check('match_events_id_is_ulid', sql`${table.id} ~ '^[0-7][0-9A-HJKMNP-TV-Z]{25}$'`),
    check('match_events_payload_size', sql`pg_column_size(${table.payload}) < 16384`),
  ],
);

/** The one device that may add events to a match. Changed only by take_scoring_lock(). */
export const scoringLocks = pgTable(
  'scoring_locks',
  {
    matchId: uuid()
      .primaryKey()
      .references(() => matches.id),
    holderId: uuid()
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    deviceId: text().notNull(),
    acquiredAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('scoring_locks_holder_id_index').on(table.holderId),
    check('scoring_locks_device_id_length', sql`char_length(${table.deviceId}) between 1 and 64`),
  ],
);

/** AI match reports, written only by the server. */
export const reports = pgTable(
  'reports',
  {
    id: uuid().primaryKey().defaultRandom(),
    matchId: uuid()
      .notNull()
      .references(() => matches.id),
    language: language().notNull(),
    /** The sequence of the last event the report knows about. */
    stateVersion: integer().notNull(),
    model: text().notNull(),
    claims: jsonb().notNull(),
    removedClaims: integer().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique('reports_match_id_language_state_version_unique').on(
      table.matchId,
      table.language,
      table.stateVersion,
    ),
  ],
);
