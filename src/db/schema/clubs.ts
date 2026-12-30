import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { authUsers } from 'drizzle-orm/supabase';

export const clubRole = pgEnum('club_role', ['admin', 'scorer', 'member']);
export const language = pgEnum('language', ['en', 'de']);
export const visibility = pgEnum('visibility', ['public', 'members']);
export const battingHand = pgEnum('batting_hand', ['right', 'left']);

const instant = () => timestamp({ withTimezone: true });

export const clubs = pgTable(
  'clubs',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    shortName: text().notNull(),
    grounds: text().array().notNull().default([]),
    defaultLanguage: language().notNull().default('en'),
    defaultVisibility: visibility().notNull().default('members'),
    createdAt: instant().notNull().defaultNow(),
  },
  (table) => [
    check('clubs_name_length', sql`char_length(${table.name}) between 1 and 80`),
    check('clubs_short_name_length', sql`char_length(${table.shortName}) between 1 and 12`),
  ],
);

export const memberships = pgTable(
  'memberships',
  {
    clubId: uuid()
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    userId: uuid()
      .notNull()
      .references(() => authUsers.id, { onDelete: 'cascade' }),
    role: clubRole().notNull(),
    invitedBy: uuid().references(() => authUsers.id, { onDelete: 'set null' }),
    joinedAt: instant().notNull().defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.clubId, table.userId] }),
    index('memberships_user_id_index').on(table.userId),
  ],
);

/** Only a hash of the token is stored, so a leaked database can't be used to join a club. */
export const invitations = pgTable(
  'invitations',
  {
    id: uuid().primaryKey().defaultRandom(),
    clubId: uuid()
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    email: text().notNull(),
    role: clubRole().notNull(),
    tokenHash: text().notNull().unique(),
    invitedBy: uuid()
      .default(sql`auth.uid()`)
      .references(() => authUsers.id, { onDelete: 'set null' }),
    createdAt: instant().notNull().defaultNow(),
    expiresAt: instant()
      .notNull()
      .default(sql`now() + interval '7 days'`),
    acceptedAt: instant(),
    revokedAt: instant(),
  },
  (table) => [
    index('invitations_club_id_index').on(table.clubId),
    check('invitations_email_lower_case', sql`${table.email} = lower(${table.email})`),
    check('invitations_email_length', sql`char_length(${table.email}) between 3 and 254`),
  ],
);

export const teams = pgTable(
  'teams',
  {
    id: uuid().primaryKey().defaultRandom(),
    clubId: uuid()
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    archivedAt: instant(),
  },
  (table) => [
    // Lets other tables make sure that a team belongs to the same club.
    unique('teams_id_club_id_unique').on(table.id, table.clubId),
    index('teams_club_id_index').on(table.clubId),
    check('teams_name_length', sql`char_length(${table.name}) between 1 and 60`),
  ],
);

/** Adults only, and no birth dates, addresses or phone numbers (CON-3, NFR-SEC-07). */
export const players = pgTable(
  'players',
  {
    id: uuid().primaryKey().defaultRandom(),
    clubId: uuid()
      .notNull()
      .references(() => clubs.id, { onDelete: 'cascade' }),
    /** The member this player is, if they have an account. */
    userId: uuid(),
    displayName: text().notNull(),
    initials: text().notNull(),
    shirtNumber: smallint(),
    battingHand: battingHand(),
    bowlingStyle: text(),
    adultConfirmed: boolean().notNull(),
    /** Off until it is given, and changed only by set_name_consent(). */
    publicNameConsent: boolean().notNull().default(false),
    consentChangedAt: instant(),
    consentRecordedBy: uuid().references(() => authUsers.id, { onDelete: 'set null' }),
    archivedAt: instant(),
  },
  (table) => [
    unique('players_id_club_id_unique').on(table.id, table.clubId),
    unique('players_club_id_user_id_unique').on(table.clubId, table.userId),
    check('players_adults_only', sql`${table.adultConfirmed}`),
    check('players_display_name_length', sql`char_length(${table.displayName}) between 1 and 80`),
    check('players_initials_length', sql`char_length(${table.initials}) between 1 and 6`),
    check('players_shirt_number_range', sql`${table.shirtNumber} between 0 and 999`),
    check('players_bowling_style_length', sql`char_length(${table.bowlingStyle}) <= 40`),
  ],
);
