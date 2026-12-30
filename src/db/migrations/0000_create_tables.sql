CREATE TYPE "public"."batting_hand" AS ENUM('right', 'left');--> statement-breakpoint
CREATE TYPE "public"."club_role" AS ENUM('admin', 'scorer', 'member');--> statement-breakpoint
CREATE TYPE "public"."language" AS ENUM('en', 'de');--> statement-breakpoint
CREATE TYPE "public"."visibility" AS ENUM('public', 'members');--> statement-breakpoint
CREATE TYPE "public"."match_status" AS ENUM('scheduled', 'live', 'completed', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."side" AS ENUM('home', 'away');--> statement-breakpoint
CREATE TABLE "clubs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"short_name" text NOT NULL,
	"grounds" text[] DEFAULT '{}' NOT NULL,
	"default_language" "language" DEFAULT 'en' NOT NULL,
	"default_visibility" "visibility" DEFAULT 'members' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clubs_name_length" CHECK (char_length("clubs"."name") between 1 and 80),
	CONSTRAINT "clubs_short_name_length" CHECK (char_length("clubs"."short_name") between 1 and 12)
);
--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"club_id" uuid NOT NULL,
	"email" text NOT NULL,
	"role" "club_role" NOT NULL,
	"token_hash" text NOT NULL,
	"invited_by" uuid DEFAULT auth.uid(),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone DEFAULT now() + interval '7 days' NOT NULL,
	"accepted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	CONSTRAINT "invitations_tokenHash_unique" UNIQUE("token_hash"),
	CONSTRAINT "invitations_email_length" CHECK (char_length("invitations"."email") between 3 and 254)
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"club_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"role" "club_role" NOT NULL,
	"invited_by" uuid,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memberships_club_id_user_id_pk" PRIMARY KEY("club_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"club_id" uuid NOT NULL,
	"user_id" uuid,
	"display_name" text NOT NULL,
	"initials" text NOT NULL,
	"shirt_number" smallint,
	"batting_hand" "batting_hand",
	"bowling_style" text,
	"adult_confirmed" boolean NOT NULL,
	"public_name_consent" boolean DEFAULT false NOT NULL,
	"consent_changed_at" timestamp with time zone,
	"consent_recorded_by" uuid,
	"archived_at" timestamp with time zone,
	CONSTRAINT "players_id_club_id_unique" UNIQUE("id","club_id"),
	CONSTRAINT "players_club_id_user_id_unique" UNIQUE("club_id","user_id"),
	CONSTRAINT "players_adults_only" CHECK ("players"."adult_confirmed"),
	CONSTRAINT "players_display_name_length" CHECK (char_length("players"."display_name") between 1 and 80),
	CONSTRAINT "players_initials_length" CHECK (char_length("players"."initials") between 1 and 6),
	CONSTRAINT "players_shirt_number_range" CHECK ("players"."shirt_number" between 0 and 999),
	CONSTRAINT "players_bowling_style_length" CHECK (char_length("players"."bowling_style") <= 40)
);
--> statement-breakpoint
CREATE TABLE "teams" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"club_id" uuid NOT NULL,
	"name" text NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "teams_id_club_id_unique" UNIQUE("id","club_id"),
	CONSTRAINT "teams_name_length" CHECK (char_length("teams"."name") between 1 and 60)
);
--> statement-breakpoint
CREATE TABLE "match_players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_id" uuid NOT NULL,
	"club_id" uuid NOT NULL,
	"side" "side" NOT NULL,
	"player_id" uuid,
	"opponent_name" text,
	"position" smallint NOT NULL,
	CONSTRAINT "match_players_position_unique" UNIQUE("match_id","side","position"),
	CONSTRAINT "match_players_player_unique" UNIQUE("match_id","player_id"),
	CONSTRAINT "match_players_side_fits" CHECK (case "match_players"."side"
        when 'home' then "match_players"."player_id" is not null and "match_players"."opponent_name" is null
        else "match_players"."player_id" is null
      end),
	CONSTRAINT "match_players_position_range" CHECK ("match_players"."position" between 1 and 30),
	CONSTRAINT "match_players_opponent_name_length" CHECK (char_length("match_players"."opponent_name") between 1 and 80)
);
--> statement-breakpoint
CREATE TABLE "matches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"club_id" uuid NOT NULL,
	"team_id" uuid NOT NULL,
	"opponent_name" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ground" text,
	"competition" text,
	"visibility" "visibility" NOT NULL,
	"rules" jsonb NOT NULL,
	"toss" jsonb,
	"status" "match_status" DEFAULT 'scheduled' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "matches_id_club_id_unique" UNIQUE("id","club_id"),
	CONSTRAINT "matches_opponent_name_length" CHECK (char_length("matches"."opponent_name") between 1 and 80),
	CONSTRAINT "matches_ground_length" CHECK (char_length("matches"."ground") <= 80),
	CONSTRAINT "matches_competition_length" CHECK (char_length("matches"."competition") <= 80)
);
--> statement-breakpoint
CREATE TABLE "match_events" (
	"id" text PRIMARY KEY NOT NULL,
	"match_id" uuid NOT NULL,
	"sequence" integer NOT NULL,
	"type" text NOT NULL,
	"version" smallint NOT NULL,
	"payload" jsonb NOT NULL,
	"created_by" uuid DEFAULT auth.uid(),
	"device_id" text NOT NULL,
	"client_created_at" timestamp with time zone NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_events_match_id_sequence_unique" UNIQUE("match_id","sequence"),
	CONSTRAINT "match_events_id_is_ulid" CHECK ("match_events"."id" ~ '^[0-7][0-9A-HJKMNP-TV-Z]{25}$'),
	CONSTRAINT "match_events_payload_size" CHECK (pg_column_size("match_events"."payload") < 16384)
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"match_id" uuid NOT NULL,
	"language" "language" NOT NULL,
	"state_version" integer NOT NULL,
	"model" text NOT NULL,
	"claims" jsonb NOT NULL,
	"removed_claims" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reports_match_id_language_state_version_unique" UNIQUE("match_id","language","state_version")
);
--> statement-breakpoint
CREATE TABLE "scoring_locks" (
	"match_id" uuid PRIMARY KEY NOT NULL,
	"holder_id" uuid NOT NULL,
	"device_id" text NOT NULL,
	"acquired_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scoring_locks_device_id_length" CHECK (char_length("scoring_locks"."device_id") between 1 and 64)
);
--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_invited_by_users_id_fk" FOREIGN KEY ("invited_by") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_consent_recorded_by_users_id_fk" FOREIGN KEY ("consent_recorded_by") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "teams" ADD CONSTRAINT "teams_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_players" ADD CONSTRAINT "match_players_match_of_same_club" FOREIGN KEY ("match_id","club_id") REFERENCES "public"."matches"("id","club_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_players" ADD CONSTRAINT "match_players_player_of_same_club" FOREIGN KEY ("player_id","club_id") REFERENCES "public"."players"("id","club_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_club_id_clubs_id_fk" FOREIGN KEY ("club_id") REFERENCES "public"."clubs"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matches" ADD CONSTRAINT "matches_team_of_same_club" FOREIGN KEY ("team_id","club_id") REFERENCES "public"."teams"("id","club_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_events" ADD CONSTRAINT "match_events_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_events" ADD CONSTRAINT "match_events_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "auth"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scoring_locks" ADD CONSTRAINT "scoring_locks_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scoring_locks" ADD CONSTRAINT "scoring_locks_holder_id_users_id_fk" FOREIGN KEY ("holder_id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "invitations_club_id_index" ON "invitations" USING btree ("club_id");--> statement-breakpoint
CREATE INDEX "memberships_user_id_index" ON "memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "teams_club_id_index" ON "teams" USING btree ("club_id");--> statement-breakpoint
CREATE INDEX "match_players_player_id_index" ON "match_players" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "matches_club_id_starts_at_index" ON "matches" USING btree ("club_id","starts_at");--> statement-breakpoint
CREATE INDEX "match_events_created_by_index" ON "match_events" USING btree ("created_by");--> statement-breakpoint
CREATE INDEX "scoring_locks_holder_id_index" ON "scoring_locks" USING btree ("holder_id");