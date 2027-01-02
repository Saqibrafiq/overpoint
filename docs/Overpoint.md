# Overpoint: Project Documentation

Everything for Overpoint in one file: the project overview, the requirements specification, the architecture decision records and the engineering and design handbook.

## Contents

- [Part 1: Project overview](#part-1-project-overview)
- [Part 2: Requirements specification](#part-2-requirements-specification)
- [Part 3: Architecture decision records](#part-3-architecture-decision-records)
  - [ADR-0001: Cricsheet data for model training and demo matches](#adr-0001-cricsheet-data-for-model-training-and-demo-matches)
  - [ADR-0002: Win probability runs in the browser](#adr-0002-win-probability-runs-in-the-browser)
  - [ADR-0003: Cricket rules live in a pure, framework-free domain layer](#adr-0003-cricket-rules-live-in-a-pure-framework-free-domain-layer)
  - [ADR-0004: AI match reports must cite deliveries, and their numbers are validated](#adr-0004-ai-match-reports-must-cite-deliveries-and-their-numbers-are-validated)
  - [ADR-0005: Gradient-boosted trees (LightGBM) for the win-probability model](#adr-0005-gradient-boosted-trees-lightgbm-for-the-win-probability-model)
  - [ADR-0006: Scoring is event-sourced and offline-first](#adr-0006-scoring-is-event-sourced-and-offline-first)
  - [ADR-0007: Supabase (Postgres, Auth, Realtime) with Drizzle and row-level security](#adr-0007-supabase-postgres-auth-realtime-with-drizzle-and-row-level-security)
- [Part 4: Engineering and design handbook](#part-4-engineering-and-design-handbook)

---

# Part 1: Project overview

## Overpoint

**Professional match intelligence for grassroots cricket.**

Score your club's matches ball by ball on any phone, even with no signal at the ground. Overpoint turns them into what usually only professional teams get: live win probability for everyone following from home, a post-match debrief with turning points and what-if scenarios, wagon wheels, and an AI match report where every claim links back to the ball it came from.

> **Status:** Phase 1 in development. See the [roadmap](#roadmap).
> Live demo: _coming soon_ (try it without a club: demo matches need no sign-in)

---

### At a glance

|                         |                                                                                                                                                                                                                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **What**                | Live scoring, live win probability, post-match debrief and AI match reports for club cricket                                                                                                                                   |
| **Who it is for**       | Club scorers at the ground, captains and coaches reviewing matches, players, and members and families following from home                                                                                                      |
| **Stack**               | Next.js 16 (App Router) · React 19 · TypeScript (strict) · Supabase (Postgres, Auth, Realtime, EU region) · Drizzle ORM · IndexedDB (Dexie) · PWA (Serwist) · ONNX Runtime Web · Web Workers · Vercel AI SDK · Tailwind CSS v4 |
| **Data**                | Your club's own matches. Open professional ball-by-ball data from [Cricsheet](https://cricsheet.org) trains the win-probability model and powers the demo matches                                                              |
| **Quality gates**       | Pure domain layer with 100% branch coverage · offline scoring tests · database access-policy tests · Playwright E2E with axe on every page · AI report evals in CI · architecture rules checked in CI                          |
| **Running cost target** | €0 on free tiers (Vercel Hobby, Supabase Free, model runs on the visitor's device)                                                                                                                                             |

---

### Features (Phase 1)

#### Club setup

A club admin creates the club, its teams (1st XI, 2nd XI…) and the squad, and invites scorers and members. Player names are only shown publicly with the player's recorded consent.

#### Live scoring that works without signal

Built for a scorer standing at the boundary with one hand free:

- the common outcomes (dot, 1, 2, 3, 4, 6) take **one tap**; extras and wickets take two or three
- tap where the shot went on a field diagram to build wagon wheels (optional per ball)
- undo the last ball or correct any earlier one
- **every ball is saved on the phone first** and synced when signal returns; nothing is lost if the browser closes or the battery dies
- the app enforces the match rules: over limits, bowler limits, innings end, target reached

#### Live scorecard for everyone

Members, families and the opposition follow live through a link, without an account: score, batting and bowling cards, partnerships, required rate and over-by-over, updated within seconds.

#### Live win probability

A model trained on thousands of professional matches estimates each side's chance after every ball. It runs **in the browser** (ONNX Runtime Web in a Web Worker), so it costs nothing to run and updates instantly. The app is clear that it is trained on professional cricket.

#### Post-match debrief

Where was the match won or lost?

- **turning points**: the balls and overs that moved win probability the most
- **what-if**: change any ball (the dropped catch is held, the four is stopped) and watch the rest of the match recalculate
- **wagon wheels**, partnerships, bowling spells and a ball-by-ball replay

#### AI match report

A ready-to-post match report for the club website or social media, in English or German. **Every claim cites the balls it is based on**, and every number is checked against the scored data before the report is shown.

#### Try it without a club

Demo matches from professional cricket let anyone explore the scorecard, win probability, debrief and AI report without signing in, and a scoring sandbox lets you score a few overs yourself.

#### Built for everyone

WCAG 2.2 AA, full keyboard support, a high-contrast mode for scoring in bright sunlight, charts with text alternatives, motion that respects `prefers-reduced-motion`, and English and German throughout.

---

### Architecture

A **modular monolith** with vertical feature slices. Each slice exposes one public `index.ts`. Dependencies only point inwards (`app → features → domain/shared`), and dependency-cruiser fails the build on any violation.

```
src/
  app/                  routes only: compose features, no business logic
  features/
    auth/               sign-in, invitations, account and data deletion
    club-admin/         club, teams, squad, members, roles, consent
    match-setup/        fixtures, rules, toss, playing XIs, scorer assignment
    scoring/            scoring pad, field diagram, offline event store, sync
    live-scorecard/     public live view with realtime updates
    win-probability/    worker client, probability chart
    debrief/            turning points, what-if, wagon wheels, replay
    match-report/       AI report, citations, validation
    demo/               demo club, demo matches, scoring sandbox
    <slice>/  components/ hooks/ server/ domain/ index.ts  ← the only public entry
  domain/               pure cricket logic, no framework imports
    events/             match events and folding them into state
    delivery/           legal deliveries, extras, dismissals
    innings/            innings state machine
    match/              match rules, target, result
    features/           model input features
  shared/               design system (ui), utilities (lib), config, i18n
  db/                   Drizzle schema, migrations, access policies
workers/
  win-probability.worker.ts   ONNX inference off the main thread
data/pipeline/          Cricsheet → training data and demo matches
model/training/         model training (Python), ONNX export
docs/                   this document and new ADRs
```

#### How a ball gets from the ground to everyone's phone

```
Scorer taps "4"
  → domain validates the event against the current match state
  → event saved in IndexedDB on the scorer's phone (UI confirms instantly)
  → outbox sends it when online (idempotent, retried until acknowledged)
  → server checks the scorer's lock and appends it to match_events (append-only)
  → Supabase Realtime pushes it to everyone watching
  → each viewer's browser folds events into match state and runs the win-probability model locally
```

#### Selected decisions

| ADR                                                                                     | Decision                                                                | Why                                                                                                |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [0001](#adr-0001-cricsheet-data-for-model-training-and-demo-matches)                    | Cricsheet data for model training and demo matches                      | Free, open, thousands of matches; the product's own data comes from club scoring                   |
| [0002](#adr-0002-win-probability-runs-in-the-browser)                                   | Win probability runs in the browser (ONNX in a Web Worker)              | €0 running cost, instant updates and what-if, no inference server                                  |
| [0003](#adr-0003-cricket-rules-live-in-a-pure-framework-free-domain-layer)              | Cricket rules live in a pure, framework-free domain layer               | Scoring rules are where bugs destroy trust; tested once, used everywhere                           |
| [0004](#adr-0004-ai-match-reports-must-cite-deliveries-and-their-numbers-are-validated) | AI reports must cite deliveries, and their numbers are validated        | An AI report that invents a statistic is worse than no report                                      |
| [0005](#adr-0005-gradient-boosted-trees-lightgbm-for-the-win-probability-model)         | Gradient-boosted trees (LightGBM) for win probability                   | Strong on tabular data, small and fast, monotonic constraints keep predictions sensible            |
| [0006](#adr-0006-scoring-is-event-sourced-and-offline-first)                            | Scoring is event-sourced and offline-first                              | No lost balls without signal; corrections and what-if come naturally from an event log             |
| [0007](#adr-0007-supabase-postgres-auth-realtime-with-drizzle-and-row-level-security)   | Supabase (Postgres, Auth, Realtime) with Drizzle and row-level security | One free, EU-hosted backend for data, sign-in and live updates; club data isolated in the database |

---

### Testing and quality

- **Domain:** 100% branch coverage of the cricket rules, including edge cases like runs off a no-ball, a run-out off a wide, retired batters and a tie on the last ball.
- **Offline scoring:** Playwright tests score overs with the network switched off, reload the page and kill the session mid-over, then check that every ball syncs exactly once.
- **Database:** every access policy is tested: a member of one club can never read or write another club's data, and only the assigned scorer can add balls.
- **Model:** a calibration test checks predicted probabilities against real outcomes on held-out matches.
- **AI report evals in CI:** every citation must point to a real ball and every number must match the scored data.
- **End to end:** desktop, iPhone and Android profiles, with axe accessibility checks on every page.
- **Performance budget:** Lighthouse CI on every pull request.
- **Architecture:** dependency-cruiser rules enforced in CI.

---

### Roadmap

#### Phase 1: club cricket MVP (in progress)

- [ ] Pure domain layer and match event model
- [ ] Database, sign-in, clubs, roles and access policies
- [ ] Club admin: teams, squad, consent, invitations
- [ ] Match setup with configurable club rules
- [ ] Offline-first live scoring with shot direction
- [ ] Live public scorecard with realtime updates
- [ ] Win-probability model and in-browser inference
- [ ] Post-match debrief: turning points, what-if, wagon wheels, replay
- [ ] AI match report with cited, validated claims
- [ ] Demo club, demo matches and scoring sandbox
- [ ] Pilot: Erlangen Cricket Club scores real matches with Overpoint

#### Phase 2: the club season

- [ ] Player profiles and career statistics across seasons
- [ ] Scoreboard overlay for clubs that stream their matches
- [ ] Push notifications (match start, wickets, result)
- [ ] Fixture import and CSV export
- [ ] Model recalibrated with real club match data

#### Phase 3: if it gets traction

- [ ] Training and net-session logs, coach dashboards
- [ ] League and tournament support

---

### Running locally

```bash
pnpm install
pnpm db:start        # local Supabase (Docker)
pnpm db:migrate      # apply database migrations
pnpm db:seed         # demo club and sample data
pnpm data:build      # Cricsheet → training data and demo matches
pnpm dev             # http://localhost:3000
pnpm test            # unit and domain tests
pnpm test:e2e        # Playwright
```

Copy `.env.example` to `.env.local`. Set `AI_PROVIDER` and the matching API key to generate match reports; everything else works without a key.

---

### Data, privacy and attribution

- Club data is stored in the EU. Players' names are shown publicly only with recorded consent; players and members can export or delete their data.
- Phase 1 stores data about adult players only.
- Professional match data comes from [Cricsheet](https://cricsheet.org), made available under the Open Data Commons Attribution License, and is used to train the model and for demo matches.
- Overpoint is an independent project and is not affiliated with any cricket board, league or broadcaster.

---

Built by [Saqib Rafiq](https://www.linkedin.com/in/saqib-rafiq-251919114/), also the developer of the [Erlangen Cricket Club website](https://github.com/Saqibrafiq/erlangen-cricket-club) and [members' app](https://github.com/Saqibrafiq/ecc-app).

---

# Part 2: Requirements specification

## Overpoint: Requirements Specification

|              |                                                                       |
| ------------ | --------------------------------------------------------------------- |
| **Product**  | Overpoint: professional match intelligence for grassroots cricket     |
| **Document** | Requirements specification (Phase 1 in detail, Phases 2–3 in outline) |
| **Version**  | 2.0                                                                   |
| **Date**     | 2026-12-30                                                            |
| **Owner**    | Saqib Rafiq                                                           |
| **Status**   | Baseline for Phase 1 development                                      |

Requirement keywords follow RFC 2119: **MUST** (mandatory), **SHOULD** (expected unless there is a documented reason), **MAY** (optional). Priorities use MoSCoW: **M** must, **S** should, **C** could, **W** won't (this phase).

---

### Table of contents

1. [Purpose and vision](#1-purpose-and-vision)
2. [Scope](#2-scope)
3. [Stakeholders and personas](#3-stakeholders-and-personas)
4. [Glossary](#4-glossary)
5. [Context and constraints](#5-context-and-constraints)
6. [Assumptions and dependencies](#6-assumptions-and-dependencies)
7. [User stories](#7-user-stories)
8. [Functional requirements (Phase 1)](#8-functional-requirements-phase-1)
9. [Data requirements](#9-data-requirements)
10. [Non-functional requirements](#10-non-functional-requirements)
11. [Quality scenarios](#11-quality-scenarios)
12. [Phase 2 and 3 requirements (outline)](#12-phase-2-and-3-requirements-outline)
13. [Out of scope](#13-out-of-scope)
14. [Risks](#14-risks)
15. [Acceptance and definition of done](#15-acceptance-and-definition-of-done)
16. [Traceability](#16-traceability)
17. [Open questions](#17-open-questions)
18. [Change log](#18-change-log)

---

### 1. Purpose and vision

#### 1.1 Problem

Professional teams have analysts, ball tracking and win-probability models. Grassroots clubs have a paper scorebook or a basic scoring app. After a close defeat, nobody can say with evidence where the match was lost. Match reports are written late by volunteers, or never. Members and families who can't be at the ground have no good way to follow the match live, and scoring at grounds with weak mobile signal often fails or loses data.

#### 1.2 Vision

**Every cricket match deserves professional intelligence.** Overpoint lets any club score its matches reliably at the ground and turns every ball into live win probability, a post-match debrief with turning points and what-if scenarios, and a trustworthy AI match report, at zero cost to the club.

#### 1.3 Goals

| ID  | Goal                             | Measure of success                                                                                                       |
| --- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| G-1 | Reliable scoring at the ground   | Zero lost balls across the pilot; a common outcome takes one tap                                                         |
| G-2 | Pro-style insight for club teams | A captain finds where a match was lost within 2 minutes of opening the debrief                                           |
| G-3 | Clubs' matches followed live     | Members can follow any public match live without an account, updated within 5 seconds                                    |
| G-4 | Trustworthy AI insight           | ≥ 95% of AI report claims pass validation on the eval set                                                                |
| G-5 | Run at zero cost                 | Phase 1 runs on free tiers (excluding LLM usage)                                                                         |
| G-6 | Real usage                       | Erlangen Cricket Club scores at least 3 real matches end to end with Overpoint in the pilot                              |
| G-7 | Reference-quality engineering    | Architecture rules, 100% domain branch coverage, access-policy tests, accessibility and performance gates enforced in CI |

---

### 2. Scope

#### 2.1 Phase 1: club cricket MVP (this document, in detail)

- Sign-in, clubs, teams, squads, roles and consent
- Match setup with configurable club rules
- Offline-first live ball-by-ball scoring, including shot direction
- Live public scorecard with realtime updates
- Live win probability in the browser
- Post-match debrief: turning points, what-if, wagon wheels, partnerships, replay
- AI match report with cited, validated claims
- Demo club with professional matches and a scoring sandbox
- English and German UI, installable PWA

#### 2.2 Phase 2: the club season (outline, §12)

Player profiles and career statistics, stream overlay, push notifications, fixture import and export, model recalibration with club data.

#### 2.3 Phase 3: if it gets traction (outline, §12)

Training and net-session logs, coach dashboards, leagues and tournaments.

---

### 3. Stakeholders and personas

#### 3.1 Stakeholders

| Stakeholder                             | Interest                                               | Influence             |
| --------------------------------------- | ------------------------------------------------------ | --------------------- |
| Product owner / developer (Saqib Rafiq) | Product quality, portfolio value, maintainability      | High                  |
| Club scorers                            | Fast, reliable scoring at the ground                   | High (primary users)  |
| Captains and coaches                    | Understand matches, plan improvements                  | High (primary users)  |
| Players                                 | See their performances; control their personal data    | Medium                |
| Club members, families, opposition      | Follow matches live                                    | Medium                |
| Club admins (secretaries)               | Set up the club with little effort                     | Medium                |
| Erlangen Cricket Club                   | Pilot club                                             | Medium                |
| Cricsheet                               | Open data for training and demos; requires attribution | Low (hard dependency) |
| Hiring managers and engineers           | Evaluate the project as a work sample                  | Medium                |
| AI model providers                      | LLMs for match reports                                 | Low                   |

#### 3.2 Personas

**P-1 Ravi, the club scorer (primary)**
Scores 2nd XI matches standing near the boundary, phone in one hand, often in bright sun, with weak or no mobile signal. Has scored on paper for years and won't accept an app that loses a ball. Needs speed, big buttons and certainty that everything is saved.

**P-2 Daniel, the captain (primary)**
Captains the 1st XI in the Bavarian league. After a close defeat he wants to show the team, with evidence, which overs lost the match and what a different decision would have changed.

**P-3 Priya, the coach**
Coaches adult teams. Wants wagon wheels and patterns: where batters score, which bowlers leak runs at the death.

**P-4 Meera, the family member following from home**
Her husband plays. She opens the link from the club's WhatsApp group on her phone, with no account and no app to install, and wants to know the score and who is winning.

**P-5 Anna, the club admin**
Club secretary with little time. Sets up teams and players once per season, invites scorers, and handles players' privacy wishes.

**P-6 Tom, the reviewing engineer (portfolio audience)**
An engineering manager reviewing a candidate. Spends 5–10 minutes. Opens the demo without signing in, then the README, ADRs and tests.

**P-7 Lena, the screen-reader user**
Blind club member who follows her team's matches with a screen reader and keyboard, and needs the same information as everyone else, including what the charts show.

---

### 4. Glossary

| Term                        | Meaning                                                                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Delivery / ball**         | One bowled ball, identified by innings, over and ball number.                                                                                              |
| **Legal delivery**          | A delivery that counts towards the over (not a wide or no-ball).                                                                                           |
| **Extras**                  | Runs not scored off the bat: wides, no-balls, byes, leg byes, penalty runs.                                                                                |
| **Over**                    | Six legal deliveries.                                                                                                                                      |
| **Innings**                 | One team's batting turn.                                                                                                                                   |
| **Target**                  | Runs the chasing team needs to win (first-innings total + 1, unless revised).                                                                              |
| **Required run rate (RRR)** | Runs needed divided by overs remaining.                                                                                                                    |
| **Club rules**              | The configurable rules of a match: overs per innings, players per side, maximum overs per bowler, runs for a wide or no-ball, free hit after a no-ball.    |
| **Playing XI**              | The players selected for a match.                                                                                                                          |
| **Shot direction**          | Where the ball went off the bat, recorded by tapping a field diagram; used for wagon wheels.                                                               |
| **Match event**             | One recorded fact about a match, such as a delivery, a correction or the end of an innings. Match state is always derived from the ordered list of events. |
| **Outbox**                  | Events saved on the scorer's device that are waiting to be sent to the server.                                                                             |
| **Sync**                    | Sending outbox events to the server and confirming them.                                                                                                   |
| **Scoring lock**            | The right of exactly one device to add events to a match at a time.                                                                                        |
| **Win probability (WP)**    | The model's estimate (0–100%) that a team wins, given the match state after a delivery.                                                                    |
| **WP swing**                | Change in win probability caused by one delivery.                                                                                                          |
| **Turning point**           | A delivery or over with one of the largest WP swings in a match.                                                                                           |
| **What-if / scenario**      | A user-made change to a delivery's outcome, after which the match is recalculated.                                                                         |
| **Debrief**                 | The post-match analysis view.                                                                                                                              |
| **Claim / citation**        | A statement in an AI report, and its reference to one or more deliveries.                                                                                  |
| **Demo match**              | A professional match from Cricsheet shown read-only in the demo club.                                                                                      |
| **Consent**                 | A player's recorded permission for their name to be shown publicly.                                                                                        |

---

### 5. Context and constraints

#### 5.1 System context

```
 ┌───────────────┐   events (offline-first)   ┌──────────────────────────┐
 │ Scorer's phone│ ─────────────────────────► │ Overpoint (Next.js)      │
 │ PWA + IndexedDB│ ◄── lock, confirmations ── │ server actions, routes   │
 └───────────────┘                            └─────────────┬────────────┘
                                                            │
                                              ┌─────────────▼────────────┐
 ┌───────────────┐   realtime updates         │ Supabase (EU)            │
 │ Viewers       │ ◄───────────────────────── │ Postgres + RLS, Auth,    │
 │ (no account)  │                            │ Realtime                 │
 └───────┬───────┘                            └──────────────────────────┘
         │ in-browser: domain fold + ONNX model in a Web Worker
         ▼
   win probability, debrief                    ┌──────────────────┐
                                               │ LLM provider(s)  │ ◄── AI report (server only)
 Cricsheet ──► data pipeline (build time) ──►  │ via AI SDK       │
               training data + demo matches    └──────────────────┘
```

#### 5.2 Constraints

| ID    | Constraint                                                                                                                                              | Type           |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| CON-1 | Phase 1 MUST run on free tiers (Vercel Hobby, Supabase Free, Sentry Developer), excluding LLM usage.                                                    | Budget         |
| CON-2 | Personal data MUST be stored and processed in the EU (Supabase EU region, Sentry EU region).                                                            | Legal (GDPR)   |
| CON-3 | Phase 1 MUST NOT store personal data of under-18 players. Club setup asks admins to confirm that players are adults.                                    | Legal          |
| CON-4 | Cricsheet data is used only for model training and demo matches, with attribution.                                                                      | Legal / data   |
| CON-5 | Stack: Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS v4, Supabase, Drizzle ORM, Dexie, Serwist, ONNX Runtime Web, Vercel AI SDK. | Technical      |
| CON-6 | One developer; Phase 1 must fit about 10–12 weeks of part-time work.                                                                                    | Organisational |
| CON-7 | The product MUST NOT use names, logos or branding of cricket boards, leagues or teams beyond the names users enter or the factual names in open data.   | Legal          |
| CON-8 | No tracking cookies or third-party analytics. Only the cookies needed for sign-in.                                                                      | Privacy        |
| CON-9 | Public pages MUST include a legal notice (Impressum) and privacy notice, as required in Germany.                                                        | Legal          |

---

### 6. Assumptions and dependencies

| ID  | Assumption / dependency                                                                                                                             | If wrong                                                                           |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| A-1 | Scorers have a smartphone with a current browser (iOS Safari 17+ or Chrome on Android).                                                             | Document minimum versions; keep a paper backup in early pilot matches.             |
| A-2 | A model trained on professional T20 and one-day matches is useful for club matches of 20–50 overs, when labelled as such.                           | Show WP as "experimental" for club formats; recalibrate with club data in Phase 2. |
| A-3 | One scorer per match at a time is enough for club cricket.                                                                                          | Add multi-scorer support with conflict resolution in Phase 2.                      |
| A-4 | Supabase Free tier limits (database size, realtime connections) are enough for the pilot. Free projects can be paused after a period of inactivity. | Keep activity during the season; upgrade if usage grows.                           |
| A-5 | ONNX Runtime Web runs the tree model on iOS Safari and Android Chrome (verified by a spike, ADR-0005).                                              | Fall back to evaluating the trees in TypeScript.                                   |
| A-6 | At least one LLM provider offers reliable structured output.                                                                                        | Fall back to template-based reports.                                               |
| A-7 | Cricsheet remains available under an open licence.                                                                                                  | Freeze a versioned snapshot in release assets.                                     |

---

### 7. User stories

| ID    | As a…                | I want to…                                                | So that…                                          | Priority |
| ----- | -------------------- | --------------------------------------------------------- | ------------------------------------------------- | -------- |
| US-1  | club admin           | set up teams and the squad once per season                | scorers can start matches quickly                 | M        |
| US-2  | club admin           | invite scorers and members by email                       | the right people get the right access             | M        |
| US-3  | player               | decide whether my name is shown publicly                  | I control my personal data                        | M        |
| US-4  | scorer               | set up a match with our league's rules in under 2 minutes | we start on time                                  | M        |
| US-5  | scorer               | record a ball with one tap                                | I can keep up with the game                       | M        |
| US-6  | scorer               | keep scoring with no signal                               | the match is recorded no matter what              | M        |
| US-7  | scorer               | undo or correct a ball                                    | mistakes don't ruin the scorecard                 | M        |
| US-8  | scorer               | tap where the shot went                                   | we get wagon wheels                               | S        |
| US-9  | scorer               | hand over scoring to another phone                        | a flat battery doesn't stop the match             | S        |
| US-10 | family member        | follow the match live from a link                         | I know what's happening without an app or account | M        |
| US-11 | follower             | see who is likely to win                                  | the match is more exciting to follow              | M        |
| US-12 | captain              | see where the match was won or lost                       | I can explain it to the team with evidence        | M        |
| US-13 | captain              | change a ball and see what would have happened            | we can discuss decisions in the team meeting      | M        |
| US-14 | coach                | see wagon wheels and bowling spells                       | I can find patterns to work on                    | S        |
| US-15 | club admin           | get a match report I can post                             | the club's website and social media stay active   | S        |
| US-16 | reader               | check where every report claim comes from                 | I can trust it                                    | M        |
| US-17 | reviewing engineer   | try everything without signing up                         | I can judge the product in minutes                | M        |
| US-18 | screen-reader user   | follow scores and charts without seeing them              | I get the same information as everyone            | M        |
| US-19 | German-speaking user | use the app in German                                     | I'm comfortable using it                          | M        |
| US-20 | any user             | export or delete my data                                  | my privacy rights are respected                   | M        |

---

### 8. Functional requirements (Phase 1)

Each requirement has acceptance criteria in Given / When / Then form.

#### 8.1 Accounts and access (FR-AC)

**FR-AC-01 (M) Sign-in.** Users MUST sign in with an email magic link (no passwords). Sessions last 30 days on the same device.

- _Given_ a user enters their email, _when_ they open the link on the same device within 15 minutes, _then_ they are signed in and returned to the page they came from.

**FR-AC-02 (M) Roles.** Each club membership MUST have one role: **admin** (manage club, teams, players, members, matches), **scorer** (set up and score matches), or **member** (view members-only matches and debriefs). Viewers of public matches need no account.

**FR-AC-03 (M) Invitations.** Admins MUST be able to invite people by email with a role. Invitations expire after 7 days and can be revoked.

- _Given_ an invitation link, _when_ someone signs in with a different email address, _then_ they can't join the club.

**FR-AC-04 (M) Club isolation.** Every read and write of club data MUST be authorised in the database by row-level security. _(ADR-0007)_

- _Given_ a user who belongs only to Club A, _when_ they request any Club B data through any route or directly through the database API, _then_ the request returns nothing or is rejected.

**FR-AC-05 (M) Account deletion and export.** Users MUST be able to export their personal data as JSON and delete their account. Deleting an account removes the user and their memberships; matches they scored remain, attributed to "former scorer".

**FR-AC-06 (S) Club creation.** In Phase 1, new clubs are created by invitation from the product owner (allowlist), to keep the pilot controlled.

#### 8.2 Club and squad (FR-CL)

**FR-CL-01 (M) Club profile.** Admins MUST be able to set the club name, short name, home ground(s), default language and default match visibility.

**FR-CL-02 (M) Teams.** Admins MUST be able to create, rename and archive teams (e.g. 1st XI, 2nd XI).

**FR-CL-03 (M) Players.** Admins MUST be able to add, edit and archive players with display name, batting hand, bowling style (optional) and an "adult confirmed" checkbox (CON-3).

**FR-CL-04 (M) Consent.** Each player MUST have a public-name consent flag, off by default. Without consent, public pages, live scorecards and AI reports show the player as initials plus shirt number or "Player N".

- _Given_ a player without consent, _when_ a public viewer opens the live scorecard, _then_ the player appears as initials only, while signed-in club members see the full name.

**FR-CL-05 (S) Self-service consent.** A player who is also a club member SHOULD be able to change their own consent.

**FR-CL-06 (M) Membership management.** Admins MUST be able to change roles and remove members; a club MUST always keep at least one admin.

#### 8.3 Match setup (FR-MS)

**FR-MS-01 (M) Create match.** Scorers and admins MUST be able to create a match with: own team, opponent name (free text; opponents are not Overpoint users), date and start time, ground, competition (free text, optional) and visibility (public link or members only).

**FR-MS-02 (M) Club rules.** Each match MUST have configurable rules with sensible presets ("T20", "40 overs", "50 overs", "custom"): overs per innings (5–50), players per side (6–11), maximum overs per bowler, runs for a wide and for a no-ball (1 or 2), free hit after a no-ball (on/off), whether wides are re-bowled, and whether the last batter may continue alone (off in every preset).

**FR-MS-03 (M) Playing XIs.** The scorer MUST select the own team's playing XI from the squad and enter opposition players by name, or use "Opposition 1…11" placeholders that can be renamed later.

**FR-MS-04 (M) Toss.** The scorer MUST record the toss winner and decision before the first ball.

**FR-MS-05 (M) Scorer assignment.** A match MUST have exactly one assigned scorer at a time (the scoring lock, FR-SC-12).

**FR-MS-06 (S) Duplicate match.** Scorers SHOULD be able to create a match by copying a previous one (same team, rules, likely XI) to save time.

**FR-MS-07 (M) Setup speed.** _Given_ a club with an existing squad, _when_ a scorer creates a match from a preset and the last XI, _then_ setup takes under 2 minutes (validated in usability tests).

#### 8.4 Live scoring (FR-SC)

**FR-SC-01 (M) Start of innings.** The scorer MUST choose the opening batters (striker and non-striker) and the opening bowler.

**FR-SC-02 (M) One-tap outcomes.** Dot ball, 1, 2, 3, 4 and 6 off the bat MUST each be recorded with a single tap.

- _Given_ the scoring pad is shown, _when_ the scorer taps "4", _then_ the ball is saved on the device and the scoreboard updates within 100 ms, online or offline.

**FR-SC-03 (M) Extras.** Wides, no-balls, byes and leg byes MUST be recordable with their runs in at most three taps, applying the match's club rules (FR-MS-02).

**FR-SC-04 (M) Wickets.** The wicket flow MUST capture: dismissal kind (bowled, caught, LBW, run out, stumped, hit wicket, and the rarer kinds), the fielder where relevant, which batter is out (for run-outs), runs completed before a run-out, and the incoming batter.

**FR-SC-05 (S) Shot direction.** After a scoring shot, the scorer SHOULD be able to tap where the ball went on a field diagram, or skip. Shot capture MUST be switchable off per match for scorers who want maximum speed.

**FR-SC-06 (M) Strike and overs.** The app MUST rotate the strike automatically (odd runs, end of over), prompt for the next bowler at the end of each over, and prevent the same bowler from bowling consecutive overs and exceeding the maximum overs.

**FR-SC-07 (M) Undo.** The scorer MUST be able to undo the last event with one tap, any number of times.

**FR-SC-08 (M) Corrections.** The scorer MUST be able to correct any earlier ball (outcome, batter, bowler, fielder, shot direction). The correction is stored as a new event; the whole match state is recalculated. _(ADR-0006)_

**FR-SC-09 (M) Innings and match end.** The app MUST end an innings when the batting side is all out, the overs are complete or the target is reached, and MUST let the scorer end an innings or match manually (e.g. abandoned). It MUST show the result in standard wording ("won by 4 wickets", "won by 23 runs", "tied", "no result").

**FR-SC-10 (M) Other events.** The scorer MUST be able to record retired batters (hurt or out), penalty runs, a change of batter or bowler due to injury, and a reduced-overs match with a manually entered revised target.

**FR-SC-11 (M) Scoring screen ergonomics.** The scoring pad MUST be usable one-handed on a 360 px wide phone, with touch targets of at least 56 × 56 px, a high-contrast "sunlight mode", and the screen kept awake (Wake Lock API) while scoring. A ball-by-ball log of the current over MUST always be visible.

**FR-SC-12 (M) Scoring lock and handover.** Only the device holding a match's scoring lock MAY add events. The scorer MUST be able to hand the lock to another signed-in scorer's device; the new device MUST first receive all synced events. A device that has lost the lock becomes read-only and shows why.

**FR-SC-13 (S) Scoring sound and haptics.** The scoring pad SHOULD give subtle haptic feedback (where supported) on each recorded ball.

#### 8.5 Offline and sync (FR-OF)

**FR-OF-01 (M) Offline scoring.** All scoring features (FR-SC) MUST work with no network connection.

**FR-OF-02 (M) Save first.** Each event MUST be written to IndexedDB before the UI confirms it. Reloading the page, closing the browser or a crash MUST NOT lose any confirmed event.

**FR-OF-03 (M) Automatic sync.** Pending events MUST sync automatically when the connection returns, in order, with retries and exponential backoff.

**FR-OF-04 (M) Idempotency.** Every event MUST carry a client-generated, sortable unique id (ULID) and a per-match sequence number. Sending the same event twice MUST NOT create a duplicate.

**FR-OF-05 (M) Sync status.** The scoring screen MUST always show the sync state: "All saved", "N waiting to sync" or "Sync problem" (with retry and details).

- _Given_ the scorer is offline and records 12 balls, _when_ the connection returns, _then_ within 10 seconds the status changes from "12 waiting to sync" to "All saved", and the live scorecard shows all 12 balls.

**FR-OF-06 (M) Installable PWA.** The app MUST be installable on iOS and Android, and the scoring screen and app shell MUST load offline once installed.

**FR-OF-07 (S) Storage safety.** The app SHOULD request persistent storage and warn the scorer if the device is low on storage.

#### 8.6 Live scorecard (FR-LV)

**FR-LV-01 (M) Live page.** Each match MUST have a live page showing: score, wickets, overs, run rate, target, runs needed, balls remaining, required rate, current batters and bowler, current partnership, the current over ball by ball, and the result when finished.

**FR-LV-02 (M) Realtime updates.** Synced events MUST appear on all open live pages within 5 seconds (p95), without reloading. _(ADR-0007)_

**FR-LV-03 (M) Batting and bowling cards.** Full batting and bowling cards and fall of wickets MUST be available on the live page.

**FR-LV-04 (M) Access.** Public matches MUST be viewable by anyone with the link, without an account. Members-only matches MUST require sign-in as a club member.

**FR-LV-05 (M) Freshness.** The page MUST show when the last ball was received, and show "Waiting for the scorer to reconnect" if nothing has synced for 10 minutes during a live innings.

**FR-LV-06 (S) Sharing.** The live page SHOULD have a share button with a clean preview image (Open Graph) showing the teams and current score.

**FR-LV-07 (M) Accessible updates.** Score changes MUST be announced through a polite live region, summarised per over rather than per ball.

#### 8.7 Win probability (FR-WP)

**FR-WP-01 (M) Live probability.** For limited-overs matches of 10–50 overs, the system MUST compute both teams' win probability after every delivery, on the live page and in the debrief.

**FR-WP-02 (M) In-browser inference.** Inference MUST run in the browser inside a Web Worker using the ONNX model; the main thread MUST NOT run model inference. _(ADR-0002, ADR-0005)_

**FR-WP-03 (M) Probability chart.** A chart MUST show win probability across the match, with the current ball marked and wickets indicated; selecting a point shows that ball's details.

**FR-WP-04 (M) Accessible alternative.** The chart MUST have a text summary and a data table with probability per over.

**FR-WP-05 (M) Honest labelling.** The UI MUST state that the model is trained on professional cricket, and offer a "How is this calculated?" panel in plain language.

**FR-WP-06 (M) Edge cases.** Probability MUST be exactly 100% / 0% once the result is decided; ties, reduced-overs matches (using the revised target) and matches outside the supported range MUST be handled, by hiding WP with an explanation where needed.

#### 8.8 Post-match debrief (FR-DB)

**FR-DB-01 (M) Availability.** The debrief MUST be available during the match (updated live) and after it, with the same visibility as the match.

**FR-DB-02 (M) Turning points.** The system MUST highlight the 5 deliveries with the largest absolute WP swing (ignoring swings below 5 percentage points) and the 3 overs with the largest total swing, each with a one-line description ("Wicket: R. Patel c Smith b Jones, WP 62% → 41%").

**FR-DB-03 (M) What-if.** Signed-in club members MUST be able to change the outcome of any delivery (dot, runs, extras, wicket, or wicket reversed) and see the recalculated match state, win probability and result.

- _Given_ a debrief of a lost chase, _when_ the captain changes a wicket in the 18th over into a dot ball, _then_ within 300 ms the new probability line and projected result appear next to the original.

**FR-DB-04 (M) Projection rule.** After a change, later deliveries are re-applied with their original runs and dismissals to the new state, and the scenario ends when the match is decided. Scenario results MUST be labelled as hypothetical, with the rule explained.

**FR-DB-05 (M) Scenario controls.** Users MUST be able to undo the last change, reset all changes, and combine up to 5 changes.

**FR-DB-06 (S) Share scenario.** A scenario SHOULD be encodable in the URL so club members can share it.

**FR-DB-07 (S) Wagon wheels.** Where shot direction was recorded, the debrief SHOULD show wagon wheels per batter and per innings, filterable by runs (1s, 2s, boundaries).

**FR-DB-08 (M) Partnerships and spells.** The debrief MUST show partnerships (runs, balls) and bowling spells (overs, runs, wickets, economy).

**FR-DB-09 (M) Replay.** The debrief MUST include a ball-by-ball replay with step, jump-to-over and keyboard controls (←/→, Home/End, T for next turning point).

#### 8.9 AI match report (FR-AI)

**FR-AI-01 (S) Generate report.** Club members SHOULD be able to generate a match report of 150–300 words in English or German, in a club-newsletter tone.

**FR-AI-02 (M) Grounded input.** The model MUST receive only the computed match summary (scorecard, partnerships, turning points, result), never raw events. _(ADR-0004)_

**FR-AI-03 (M) Structured claims.** The report MUST be returned as structured claims validated by a schema; each claim MUST reference at least one delivery.

**FR-AI-04 (M) Validation.** Before display, every referenced delivery MUST exist and every number MUST match the computed data. Invalid claims are removed, and the report states how many were removed.

**FR-AI-05 (M) Citations.** Each claim MUST show its citations; selecting one jumps the replay to that delivery.

**FR-AI-06 (M) Consent in reports.** Players without public-name consent MUST appear as initials in any report text that can be made public.

**FR-AI-07 (M) Untrusted names.** Player, team and ground names entered by users MUST be passed to the model only as clearly delimited data fields, never as instructions; output is still validated (FR-AI-04).

**FR-AI-08 (S) Copy for sharing.** The report SHOULD offer "copy text" and a short social-media version (≤ 280 characters) built from validated claims.

**FR-AI-09 (M) Provider configuration.** The LLM provider and model MUST be configurable via environment variables.

**FR-AI-10 (M) Graceful failure.** If no provider is configured or it fails, the report section shows a clear message; everything else keeps working.

**FR-AI-11 (M) Limits and caching.** Report generation MUST be rate-limited (e.g. 10 per club per day) and cached per match, language and match-state version.

**FR-AI-12 (M) AI disclosure.** Reports MUST be labelled as AI-generated, with the model name.

#### 8.10 Demo (FR-DM)

**FR-DM-01 (M) Demo club.** A read-only demo club MUST contain a curated set of professional matches from Cricsheet, with live scorecard, win probability, debrief and AI report, all usable without signing in.

**FR-DM-02 (S) Replay as live.** A demo match SHOULD be playable "as live" at selectable speed, so visitors see the live scorecard and probability update in real time.

**FR-DM-03 (M) Scoring sandbox.** Visitors MUST be able to try the scoring pad on a sandbox match stored only in their browser, with no account; the sandbox can be reset.

**FR-DM-04 (M) Labelling.** Demo content MUST be clearly labelled as demo data from professional cricket, with Cricsheet attribution.

#### 8.11 General (FR-GN)

**FR-GN-01 (M) Languages.** The full UI MUST be available in English and German; the language is selectable and remembered, defaulting to the browser language or the club default.

**FR-GN-02 (M) Legal pages.** The app MUST provide a privacy notice, a legal notice (Impressum) and Cricsheet attribution, linked from every page.

**FR-GN-03 (M) Theme.** Light and dark themes, following the system setting by default, plus the scoring "sunlight mode".

**FR-GN-04 (M) Landing page.** A public landing page MUST explain the product in one screen, link to the demo, and let invited users sign in.

---

### 9. Data requirements

#### 9.1 Core entities

| Entity          | Key attributes                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Club            | id, name, short name, grounds, default language, default visibility, created at                                                                                     |
| Membership      | user id, club id, role (admin, scorer, member), invited by, joined at                                                                                               |
| Invitation      | club id, email, role, token hash, expires at, revoked at                                                                                                            |
| Team            | id, club id, name, archived                                                                                                                                         |
| Player          | id, club id, display name, initials, shirt number, batting hand, bowling style, adult confirmed, public-name consent (with timestamp and who recorded it), archived |
| Match           | id, club id, team id, opponent name, date, ground, competition, visibility, rules (club rules), toss, status (scheduled, live, completed, abandoned)                |
| Match player    | id (used in match events), match id, side, player id or opposition name, batting order                                                                              |
| **Match event** | id (ULID), match id, sequence number, type, payload (JSON, schema-validated), created by, device id, client created at, server received at                          |
| Scoring lock    | match id, holder user id, device id, acquired at                                                                                                                    |
| Report          | match id, language, state version, model, claims, removed-claim count, created at                                                                                   |
| Demo match      | Cricsheet id, metadata, events (converted into the same event model)                                                                                                |

#### 9.2 Match events

**DR-01 (M) Append-only.** Match events MUST never be updated or deleted in normal operation; undo and corrections are new events (`delivery_undone`, `delivery_corrected`). _(ADR-0006)_

**DR-02 (M) Event types.** At least: `match_started`, `innings_started`, `delivery_recorded`, `delivery_corrected`, `delivery_undone`, `batter_retired`, `player_replaced`, `penalty_runs`, `overs_reduced`, `innings_ended`, `match_ended`, `scoring_lock_transferred`.

**DR-03 (M) Versioned schemas.** Each event payload MUST be validated by a versioned Zod schema shared by client and server. Old versions MUST remain readable.

**DR-04 (M) Derived state.** Match state, scorecards and statistics MUST be derived by folding events in the pure domain layer; the same fold runs on the scorer's device, viewers' browsers and the server.

**DR-05 (M) Ordering.** The server MUST reject events whose sequence number does not follow the last accepted one, returning the expected number so the client can resync.

#### 9.3 Database

**DR-06 (M)** All tables holding club data MUST have row-level security policies, tested in CI.

**DR-07 (M)** Schema changes MUST be made only through versioned migrations; production is never changed by hand.

**DR-08 (S)** A scheduled job SHOULD export each club's match events weekly to private storage as a backup (the free tier has limited backups).

#### 9.4 Cricsheet data

**DR-09 (M)** The pipeline MUST validate Cricsheet files against a schema, skip and log invalid ones, and record the data version used.

**DR-10 (M)** Demo matches MUST be converted into the same event model as club matches, so all features work on them unchanged.

**DR-11 (M)** Reconciliation: replaying every imported match through the domain layer MUST reproduce the recorded final score and result; mismatches fail the pipeline.

**DR-12 (M)** Model training MUST use a time-based split, and each model version is stored with its data range, features and calibration results.

---

### 10. Non-functional requirements

#### 10.1 Performance (NFR-PERF)

| ID          | Requirement                                                     | Target      | P   |
| ----------- | --------------------------------------------------------------- | ----------- | --- |
| NFR-PERF-01 | Recording a ball: tap to confirmed UI update, offline or online | ≤ 100 ms    | M   |
| NFR-PERF-02 | Synced event visible on live pages                              | ≤ 5 s (p95) | M   |
| NFR-PERF-03 | Largest Contentful Paint, landing and live pages (mobile, 4G)   | ≤ 2.5 s     | M   |
| NFR-PERF-04 | Interaction to Next Paint                                       | ≤ 200 ms    | M   |
| NFR-PERF-05 | Cumulative Layout Shift                                         | ≤ 0.1       | M   |
| NFR-PERF-06 | Full WP series for a 50-over match on a mid-range phone         | ≤ 1.5 s     | M   |
| NFR-PERF-07 | What-if recalculation                                           | ≤ 300 ms    | M   |
| NFR-PERF-08 | ONNX model size, loaded lazily                                  | ≤ 1 MB      | M   |
| NFR-PERF-09 | Scoring screen JavaScript (compressed)                          | ≤ 200 KB    | S   |
| NFR-PERF-10 | Lighthouse performance score (mobile) on landing and live pages | ≥ 90        | S   |

#### 10.2 Reliability (NFR-REL)

| ID         | Requirement                                                                                                                                                                                                                                                                                                | P   |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| NFR-REL-01 | Zero loss of confirmed scoring events across reloads, crashes, offline periods and lock handovers (verified by automated fault-injection tests).                                                                                                                                                           | M   |
| NFR-REL-02 | Live page, WP, debrief and what-if MUST keep working if the AI provider is down.                                                                                                                                                                                                                           | M   |
| NFR-REL-03 | If the Web Worker or ONNX runtime fails, the app shows a clear message and every other feature keeps working.                                                                                                                                                                                              | M   |
| NFR-REL-04 | Client errors MUST be caught by an error boundary per feature, so one failing feature never blanks the page.                                                                                                                                                                                               | M   |
| NFR-REL-05 | Errors MUST be reported to Sentry (free tier, EU region): error-boundary errors, unhandled client errors, worker and ONNX failures, sync failures after retries, server errors and failed report generations. Each report includes release, feature slice and, where relevant, match id and model version. | M   |
| NFR-REL-06 | Error reporting MUST NOT collect personal data: no IP addresses (`sendDefaultPii: false`), no session replay; names, emails and event payloads are scrubbed. Source maps are uploaded at build time but not served publicly.                                                                               | M   |
| NFR-REL-07 | New error types in production SHOULD trigger an email alert; error rate per release SHOULD be visible.                                                                                                                                                                                                     | S   |

#### 10.3 Correctness (NFR-COR)

| ID         | Requirement                                                                                                                                                                                                                                                                                                                               | P   |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| NFR-COR-01 | The domain layer MUST have 100% branch coverage.                                                                                                                                                                                                                                                                                          | M   |
| NFR-COR-02 | Domain tests MUST cover at least: wides and no-balls with runs, free hits, byes and leg byes, run-outs off extras and on any ball, retired batters, last-man-standing not allowed unless configured, all out before overs complete, target reached mid-over, ties, reduced overs with revised targets, corrections and undo at any point. | M   |
| NFR-COR-03 | Reconciliation (DR-11) passes for every imported Cricsheet match.                                                                                                                                                                                                                                                                         | M   |
| NFR-COR-04 | Model calibration on the held-out test set: expected calibration error ≤ 0.05; Brier score must not worsen between versions.                                                                                                                                                                                                              | M   |
| NFR-COR-05 | AI report: ≥ 95% of claims pass validation on the eval set.                                                                                                                                                                                                                                                                               | M   |

#### 10.4 Security and privacy (NFR-SEC)

| ID         | Requirement                                                                                                                                                                                     | P   |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| NFR-SEC-01 | Row-level security on every club-data table, with automated tests for each role and cross-club access (FR-AC-04).                                                                               | M   |
| NFR-SEC-02 | Server actions and route handlers MUST check authentication and role on the server, never trusting the client.                                                                                  | M   |
| NFR-SEC-03 | Secrets (service keys, LLM keys) MUST only exist on the server. The Supabase service-role key MUST never reach the client.                                                                      | M   |
| NFR-SEC-04 | All inputs (forms, URL parameters, events, scenario encodings, report requests) MUST be validated with schemas at the edge.                                                                     | M   |
| NFR-SEC-05 | Strict Content Security Policy and standard security headers.                                                                                                                                   | M   |
| NFR-SEC-06 | Rate limiting on sign-in, invitations, event sync and report generation.                                                                                                                        | M   |
| NFR-SEC-07 | GDPR: data minimisation (no birth dates, addresses or phone numbers), consent records (FR-CL-04), export and deletion (FR-AC-05), EU hosting (CON-2), a records-of-processing note in the docs. | M   |
| NFR-SEC-08 | No tracking cookies or third-party analytics; error monitoring within NFR-REL-06 is listed in the privacy notice.                                                                               | M   |
| NFR-SEC-09 | User-entered text reaches LLM prompts only as delimited data (FR-AI-07).                                                                                                                        | M   |
| NFR-SEC-10 | Dependencies scanned for known vulnerabilities in CI; secret scanning with push protection on the repository.                                                                                   | S   |

#### 10.5 Accessibility (NFR-ACC)

| ID         | Requirement                                                                                                     | P   |
| ---------- | --------------------------------------------------------------------------------------------------------------- | --- |
| NFR-ACC-01 | All pages MUST meet WCAG 2.2 AA.                                                                                | M   |
| NFR-ACC-02 | Every feature, including scoring, MUST be fully usable by keyboard, with visible focus.                         | M   |
| NFR-ACC-03 | Charts and wagon wheels MUST have text summaries and data tables.                                               | M   |
| NFR-ACC-04 | Live score changes are announced via polite live regions, summarised per over.                                  | M   |
| NFR-ACC-05 | Colour MUST NOT be the only way to distinguish teams, original vs scenario lines, or run types on wagon wheels. | M   |
| NFR-ACC-06 | Animations respect `prefers-reduced-motion`.                                                                    | M   |
| NFR-ACC-07 | axe reports zero violations on every page in E2E tests, in every theme.                                         | M   |

#### 10.6 Usability (NFR-USE)

| ID         | Requirement                                                                                                                                                                        | P   |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --- |
| NFR-USE-01 | A club scorer who has never used Overpoint scores a full over correctly, including one extra and one wicket, within 5 minutes and without instructions (validated with 5 scorers). | M   |
| NFR-USE-02 | A captain finds the biggest turning point of a match within 2 minutes of opening the debrief (validated with 5 users).                                                             | M   |
| NFR-USE-03 | All layouts work from 320 px width; the scoring pad is usable one-handed.                                                                                                          | M   |
| NFR-USE-04 | Cricket terms have short inline explanations for newer members.                                                                                                                    | S   |

#### 10.7 Maintainability (NFR-MNT)

| ID         | Requirement                                                                                                               | P   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- | --- |
| NFR-MNT-01 | Vertical feature slices with one public `index.ts` each.                                                                  | M   |
| NFR-MNT-02 | Dependency rules (`app → features → domain/shared`; `domain` imports nothing) enforced by dependency-cruiser in CI.       | M   |
| NFR-MNT-03 | TypeScript strict mode, no `any` in production code.                                                                      | M   |
| NFR-MNT-04 | Every significant decision recorded as an ADR in this document.                                                           | M   |
| NFR-MNT-05 | CI runs lint, types, unit, database-policy, E2E, accessibility, Lighthouse and architecture checks on every pull request. | M   |

#### 10.8 Compatibility (NFR-CMP)

| ID         | Requirement                                                                                                    | P   |
| ---------- | -------------------------------------------------------------------------------------------------------------- | --- |
| NFR-CMP-01 | Latest two versions of Chrome, Edge, Firefox and Safari; Safari on iOS 17+ and Chrome on Android.              | M   |
| NFR-CMP-02 | E2E tests run on desktop Chromium, iPhone (WebKit) and Android (Chromium) profiles, including offline scoring. | M   |

#### 10.9 Cost (NFR-COST)

| ID          | Requirement                                                                                           | P   |
| ----------- | ----------------------------------------------------------------------------------------------------- | --- |
| NFR-COST-01 | Hosting, database, auth, realtime and error monitoring stay within free tiers for the pilot.          | M   |
| NFR-COST-02 | LLM spend stays under €5 per month through caching and rate limits, with a spend cap at the provider. | S   |

#### 10.10 Visual design (NFR-VIS)

Overpoint should look like a product, not a demo. The visual identity is defined once, in tokens, and every screen and chart is built from it.

| ID         | Requirement                                                                                                                                                                                                                                                  | P   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --- |
| NFR-VIS-01 | **Design tokens.** Colour, typography, spacing, radius, shadow, motion duration and easing are defined as tokens in one source (Tailwind CSS v4 `@theme`) and used everywhere; hard-coded colours or sizes fail linting.                                     | M   |
| NFR-VIS-02 | **Palettes.** Light, dark and high-contrast sunlight palettes are complete token sets: neutral surfaces, one brand accent, semantic colours and two team colours. All text and UI pairs meet WCAG 2.2 AA contrast, checked automatically.                    | M   |
| NFR-VIS-03 | **Team colours.** A fixed, colour-blind-safe pair, always combined with a label or line style.                                                                                                                                                               | M   |
| NFR-VIS-04 | **Typography.** One self-hosted variable font for UI text and tabular figures for every score, rate and probability.                                                                                                                                         | M   |
| NFR-VIS-05 | **Chart styling.** One shared chart theme from tokens: team-coloured probability lines (solid original, dashed scenario), wicket markers, a subtle 50% reference line, light gridlines, readable labels at 320 px, consistent tooltips.                      | M   |
| NFR-VIS-06 | **Scoring layout.** On phones the scoring screen stacks: compact score and sync status at the top, the current over log, then the scoring pad filling the lower half within thumb reach; wicket and extras flows open as bottom sheets.                      | M   |
| NFR-VIS-07 | **Live and debrief layout.** Mobile-first: sticky score at the top, probability chart, then cards. From tablet width, chart and cards sit side by side; on desktop the turning points and AI report form a side column. No horizontal scrolling from 320 px. | M   |
| NFR-VIS-08 | **View transitions.** Page transitions and score changes SHOULD animate (View Transitions API, Motion); all are skipped under `prefers-reduced-motion`.                                                                                                      | S   |
| NFR-VIS-09 | **Component catalogue.** Every shared component and chart has Storybook stories for all states, both themes and sunlight mode, mobile and desktop, with the accessibility add-on; published with each release.                                               | M   |
| NFR-VIS-10 | **Visual regression.** Storybook stories SHOULD be screenshot-tested in CI.                                                                                                                                                                                  | S   |
| NFR-VIS-11 | **States designed, not defaulted.** Loading (layout-matching skeletons), empty, offline and error states are designed for every feature.                                                                                                                     | M   |

---

### 11. Quality scenarios

| ID    | Quality         | Scenario                                                                     | Expected response                                                                                                    |
| ----- | --------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| QS-1  | Reliability     | Ravi scores 6 overs with no signal, then his browser is closed by the system | On reopening, all balls are there; they sync within 10 s once signal returns, each exactly once                      |
| QS-2  | Performance     | Ravi taps "1" during a quick single                                          | Scoreboard and strike update within 100 ms                                                                           |
| QS-3  | Correctness     | Ravi realises a ball 3 overs ago was a leg bye, not a run off the bat        | He corrects it; batter and bowler figures, totals and WP are recalculated on all devices                             |
| QS-4  | Realtime        | Meera has the live page open at home                                         | Each synced ball appears within 5 s without reloading                                                                |
| QS-5  | Security        | A member of Club A edits a request to fetch Club B's match                   | The database returns nothing; the attempt is visible in logs                                                         |
| QS-6  | Insight         | Daniel opens the debrief of a 6-run defeat                                   | He sees the turning overs at the top and tests a what-if within 2 minutes                                            |
| QS-7  | Trust           | The LLM states a partnership of 70 when it was 67                            | The claim is removed and the report shows "1 claim removed"                                                          |
| QS-8  | Privacy         | A player without consent took 4 wickets                                      | Public scorecard and report show initials only; members see the full name                                            |
| QS-9  | Observability   | Sync fails repeatedly for one scorer after a release                         | Sentry shows the error with release and match id within minutes; an alert email is sent                              |
| QS-10 | Accessibility   | Lena follows a live match with a screen reader                               | She hears an over summary after each over and can read probability per over in a table                               |
| QS-11 | Maintainability | A developer imports a React component into `src/domain`                      | CI fails with a dependency-cruiser violation                                                                         |
| QS-12 | Portfolio       | Tom has 5 minutes                                                            | He opens the demo without signing in, scores an over in the sandbox, and finds ADRs and test results from the README |

---

### 12. Phase 2 and 3 requirements (outline)

Recorded to keep the Phase 1 architecture compatible; detailed before Phase 2 starts.

#### 12.1 Phase 2: the club season

| ID       | Requirement                                                                           | P   |
| -------- | ------------------------------------------------------------------------------------- | --- |
| FR-P2-01 | Player profiles with career batting and bowling statistics across matches and seasons | M   |
| FR-P2-02 | Scoreboard overlay URL for clubs streaming matches                                    | S   |
| FR-P2-03 | Push notifications: match start, wickets (optional), result                           | S   |
| FR-P2-04 | Fixture import from CSV; scorecard export (CSV, PDF)                                  | S   |
| FR-P2-05 | Model recalibration using the club's own completed matches                            | S   |
| FR-P2-06 | Self-service club sign-up with verification                                           | M   |
| FR-P2-07 | Junior cricket with parental consent flows                                            | C   |

#### 12.2 Phase 3: if it gets traction

| ID       | Requirement                                       | P   |
| -------- | ------------------------------------------------- | --- |
| FR-P3-01 | Training and net-session logs                     | C   |
| FR-P3-02 | Coach dashboards comparing players across matches | C   |
| FR-P3-03 | League and tournament support (fixtures, tables)  | C   |

---

### 13. Out of scope

Not in Phase 1:

- DLS calculation (revised targets are entered manually)
- Video streaming, video analysis and ball tracking
- Data about players under 18
- Multiple simultaneous scorers on one match
- Payments, subscriptions or advertising
- Native app-store apps (the PWA covers mobile)
- Live professional match data
- Betting odds, fantasy sports or gambling-related content
- Official board, league or team logos and branding

---

### 14. Risks

| ID   | Risk                                                           | Likelihood | Impact | Mitigation                                                                                    |
| ---- | -------------------------------------------------------------- | ---------- | ------ | --------------------------------------------------------------------------------------------- |
| R-1  | Scorers don't trust the app and stay with paper                | Medium     | High   | One-tap scoring, visible sync status, pilot with ECC, paper backup in the first pilot matches |
| R-2  | Scoring events lost or duplicated during offline sync          | Medium     | High   | Save-first, ULIDs, sequence numbers, fault-injection tests (ADR-0006)                         |
| R-3  | Model poorly calibrated for club cricket                       | High       | Medium | Honest labelling, club-format range limits, recalibration in Phase 2                          |
| R-4  | Cross-club data leak                                           | Low        | High   | RLS on every table, policy tests in CI, server-side role checks                               |
| R-5  | LLM invents facts or follows instructions hidden in names      | Medium     | High   | Grounded summaries, delimited data, validation, evals (ADR-0004)                              |
| R-6  | Supabase free-tier limits or project pausing                   | Medium     | Medium | Monitor usage; scheduled activity during the season; weekly event export (DR-08)              |
| R-7  | iOS Safari limits for PWAs (storage eviction, background sync) | Medium     | Medium | Save-first, persistent storage request, sync on app open and on reconnect                     |
| R-8  | GDPR mistakes with player data                                 | Low        | High   | Data minimisation, consent by default off, adults only, export and deletion                   |
| R-9  | Scope creep                                                    | High       | Medium | MoSCoW; Phase 2 starts only after Phase 1 acceptance                                          |
| R-10 | Solo-developer time runs short                                 | Medium     | Medium | Build order puts scoring and live scorecard first; Should items last                          |

---

### 15. Acceptance and definition of done

#### 15.1 Phase 1 is accepted when

1. All **M** requirements in §8–§10 are implemented and verified.
2. The pilot is complete: Erlangen Cricket Club has scored at least 3 real matches end to end with no lost or duplicated balls (G-6).
3. Usability tests meet NFR-USE-01 and NFR-USE-02.
4. Model calibration meets NFR-COR-04, and the AI eval set meets NFR-COR-05 (otherwise the report feature stays hidden).
5. The production app and demo are public and linked from the README.
6. This document's ADRs reflect the built system.

#### 15.2 Definition of done (per feature)

- Acceptance criteria met and covered by automated tests
- Domain logic at 100% branch coverage; access policies tested for every role
- Playwright E2E with axe for the user-facing flow, on desktop, iPhone and Android profiles (and offline, where relevant)
- Loading, empty, offline and error states designed and implemented
- Storybook stories for new or changed shared components, in all themes
- English and German translations
- Errors reported to Sentry with the feature-slice tag
- No Lighthouse budget regressions
- Docs and ADRs updated where relevant
- Code reviewed (self-review checklist, including AI-assisted code)

---

### 16. Traceability

#### ADR index

- [**ADR-0001:**](#adr-0001-cricsheet-data-for-model-training-and-demo-matches) Cricsheet data for model training and demo matches
- [**ADR-0002:**](#adr-0002-win-probability-runs-in-the-browser) Win probability runs in the browser, ONNX in a Web Worker
- [**ADR-0003:**](#adr-0003-cricket-rules-live-in-a-pure-framework-free-domain-layer) Cricket rules live in a pure, framework-free domain layer
- [**ADR-0004:**](#adr-0004-ai-match-reports-must-cite-deliveries-and-their-numbers-are-validated) AI match reports must cite deliveries, and their numbers are validated
- [**ADR-0005:**](#adr-0005-gradient-boosted-trees-lightgbm-for-the-win-probability-model) Gradient-boosted trees (LightGBM) for the win-probability model
- [**ADR-0006:**](#adr-0006-scoring-is-event-sourced-and-offline-first) Scoring is event-sourced and offline-first
- [**ADR-0007:**](#adr-0007-supabase-postgres-auth-realtime-with-drizzle-and-row-level-security) Supabase (Postgres, Auth, Realtime) with Drizzle and row-level security

#### Requirements to goals, decisions and verification

| Requirement area            | Goals    | ADRs       | Verified by                                                  |
| --------------------------- | -------- | ---------- | ------------------------------------------------------------ |
| FR-AC (accounts and access) | G-7      | 0007       | RLS policy tests, E2E                                        |
| FR-CL (club and squad)      | G-6      | 0007       | E2E, policy tests                                            |
| FR-MS (match setup)         | G-1      | 0003       | Domain tests, E2E, usability tests                           |
| FR-SC (live scoring)        | G-1      | 0003, 0006 | Domain tests, E2E, usability tests                           |
| FR-OF (offline and sync)    | G-1      | 0006, 0007 | Offline E2E, fault-injection tests                           |
| FR-LV (live scorecard)      | G-3      | 0006, 0007 | Realtime E2E, performance tests                              |
| FR-WP (win probability)     | G-2, G-5 | 0002, 0005 | Worker tests, calibration, performance                       |
| FR-DB (debrief)             | G-2      | 0002, 0003 | Domain tests, E2E, usability tests                           |
| FR-AI (AI report)           | G-4      | 0004       | Validation tests, evals in CI                                |
| FR-DM (demo)                | G-7      | 0001       | Reconciliation, E2E                                          |
| NFR-SEC                     | G-7      | 0007       | Policy tests, header checks, dependency scans                |
| NFR-REL                     | G-1, G-7 | 0006       | Fault injection, Sentry test event per release               |
| NFR-VIS                     | G-7      | —          | Token lint rule, contrast checks, Storybook screenshot tests |

---

### 17. Open questions

| ID   | Question                                                                                                           | Needed by      |
| ---- | ------------------------------------------------------------------------------------------------------------------ | -------------- |
| OQ-1 | Which presets do German club leagues need (e.g. 40-over league rules, wide penalty runs)? Confirm with ECC.        | Match setup    |
| OQ-2 | One model per innings with format as a feature, or separate models per format? Provisionally answered by ADR-0005. | Model training |
| OQ-3 | How are opposition players handled across matches: free text each time, or a reusable opposition list per club?    | Match setup    |
| OQ-4 | Should what-if be available to public viewers, or club members only (current spec)?                                | Debrief        |
| OQ-5 | Which LLM provider is the default, based on eval results and cost?                                                 | AI report      |
| OQ-6 | Which curated professional matches form the demo set?                                                              | Demo           |
| OQ-7 | Who is listed as the controller in the privacy notice: the developer or each club? Check before the pilot.         | Before pilot   |

---

### 18. Change log

| Version | Date       | Change                                                                                                                                                                                                                                          |
| ------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.0     | 2026-12-24 | Initial baseline: professional match replay first                                                                                                                                                                                               |
| 1.1     | 2026-12-30 | Visual design, error reporting, ADR index, model ADR                                                                                                                                                                                            |
| 2.0     | 2026-12-30 | **Club-first rewrite:** Phase 1 is now live club scoring, live scorecard, debrief and AI reports; professional data used for model training and demos only. Added accounts, clubs, consent, offline sync, realtime, GDPR; ADR-0006 and ADR-0007 |

---

# Part 3: Architecture decision records

## ADR-0001: Cricsheet data for model training and demo matches

- **Status:** Accepted (revised 2026-12-30 for the club-first plan)
- **Date:** 2026-12-24

### Context

Overpoint's product data is the club's own matches, scored live. Two things still need professional data:

1. **The win-probability model** needs thousands of complete ball-by-ball matches to train on. A club produces a few dozen matches a season.
2. **The demo** must let anyone (including reviewers) explore every feature without signing in or scoring a match first.

Options considered: commercial cricket data APIs (paid, licensed against public demos), scraping scorecard sites (fragile, against terms of service), and **Cricsheet**: free ball-by-ball JSON for thousands of men's and women's matches, under an open attribution licence.

### Decision

Use Cricsheet for exactly two purposes:

- **Training data** for the win-probability model (ADR-0005).
- **Demo matches** in a read-only demo club, converted into the **same match event model** as club matches (ADR-0006), so every feature works on them unchanged.

A build-time pipeline (`data/pipeline`) downloads a pinned snapshot, validates every file with Zod, converts matches to events, and runs a reconciliation check: replaying each match through the domain layer must reproduce the recorded result.

### Consequences

- **Positive:** €0 data cost, a large training set, and a demo that needs no account.
- **Positive:** converting professional matches into the club event model tests the domain layer against thousands of real scorecards.
- **Negative:** the model learns professional cricket; club matches score differently. The UI labels this honestly, and Phase 2 recalibrates with club data.
- **Negative:** Cricsheet has no shot-direction data, so demo matches have no wagon wheels. Wagon wheels come from club scoring.
- **Obligation:** Cricsheet must be credited wherever its data appears.

---

## ADR-0002: Win probability runs in the browser

- **Status:** Accepted
- **Date:** 2026-12-24

### Context

Win probability is calculated after every delivery, live for everyone following a club match, and the debrief's what-if feature recalculates the rest of a match whenever the user changes an outcome. A 50-over match has around 600 deliveries, so one what-if change can mean hundreds of inferences, and users will change outcomes repeatedly.

Options considered:

1. **Inference server** (e.g. a Python API): flexible, but costs money to host, adds latency to every what-if change, and is one more service to operate.
2. **Hand-written formula in TypeScript**: no dependencies, but far less accurate than a trained model, and hard to improve.
3. **Trained model exported to ONNX, run in the browser with ONNX Runtime Web inside a Web Worker.**

### Decision

Train the model offline in Python (`model/training`), export it to ONNX, version it, and ship it as a static file. The app loads it once into a dedicated Web Worker (`workers/win-probability.worker.ts`). The main thread sends batches of feature vectors and receives probabilities back, so the UI never blocks.

Feature engineering (turning a delivery state into the model's inputs) lives in the pure domain layer and is shared by the training pipeline's test fixtures, so training and inference cannot drift apart.

### Consequences

- **Positive:** no inference cost, works offline once loaded, and what-if recalculation feels instant.
- **Positive:** demonstrates ML in the browser and worker-based performance work, both rare in frontend portfolios.
- **Negative:** the model file adds to the first load. It must stay small (target under 1 MB) and load lazily, only when a replay opens.
- **Negative:** the model can only use features available in both Cricsheet data and club scoring (score, wickets, balls remaining, target, overs limit). Venue or player-quality features are deferred.
- **Positive for live viewing:** every viewer computes probabilities on their own device, so a popular live match adds no server load.
- **Guardrail:** a calibration test on held-out matches runs in CI; a new model version is only accepted if calibration does not get worse.

---

## ADR-0003: Cricket rules live in a pure, framework-free domain layer

- **Status:** Accepted
- **Date:** 2026-12-24

### Context

Everything in Overpoint depends on getting cricket's scoring rules exactly right: legal and illegal deliveries, extras, who is on strike, dismissals, the end of an innings, the target, and the result. One wrong rule produces a wrong scoreboard, wrong model inputs and wrong AI reports. The rules are also full of edge cases (runs off a no-ball, a run-out off a wide, a tie, rain-shortened targets).

The Erlangen Cricket Club projects showed that keeping this kind of logic free of framework code makes it easy to test exhaustively.

### Decision

All cricket logic lives in `src/domain` as pure TypeScript functions and immutable data:

- no imports from React, Next.js or any I/O
- an innings is a state machine: `applyDelivery(state, delivery) → newState`
- live scoring, the live scorecard, replay, the what-if feature, server-side report summaries and model feature engineering all use the same functions
- the domain also folds match events (ADR-0006) into state, and validates each new event against the current state before it is accepted

dependency-cruiser enforces that `src/domain` imports nothing outside itself. The domain layer has a **100% branch coverage** requirement in CI.

### Consequences

- **Positive:** the rules are tested once and trusted everywhere; replay, what-if and the model cannot disagree about the state of a match.
- **Positive:** the what-if feature becomes simple: change one delivery, then re-apply the remaining deliveries with the same state machine.
- **Positive:** the same code runs on the scorer's phone, every viewer's browser and the server, so they can never disagree about the score.
- **Positive:** club rules (overs, wide runs, free hits) are data passed into pure functions, so new league presets need no code changes.
- **Negative:** some duplication at the edges, where UI components need data shaped differently from the domain model. Mapping happens in each feature slice.

---

## ADR-0004: AI match reports must cite deliveries, and their numbers are validated

- **Status:** Accepted
- **Date:** 2026-12-24

### Context

Large language models write fluent match reports, but they also invent statistics ("his third six of the over", "a 70-run partnership") that sound plausible and are wrong. In a product whose value is trustworthy cricket intelligence, one invented number in a report undermines everything else.

### Decision

1. **Structured output.** The model returns the report as a list of claims validated with a Zod schema. Each claim has its text and one or more delivery references (innings, over, ball).
2. **Grounded input.** The model receives the computed match summary (scorecard, partnerships, turning points from the win-probability model), not raw files, so it never has to calculate anything itself.
3. **Validation before display.** Every delivery reference must exist in the match. Every number in a claim is checked against the computed data. Claims that fail are dropped, and the report shows how many were removed.
4. **Clickable citations.** In the UI, each citation jumps the replay to the referenced delivery, so users can check any claim themselves.
5. **Evals in CI.** A fixed set of matches is used to generate reports on every pull request that touches the report feature. The build fails if the share of valid claims drops below the agreed threshold.

6. **Untrusted names.** Player, team and ground names typed by club users are passed only as delimited data fields, never as instructions. Players without public-name consent appear as initials.

The provider is configurable through the Vercel AI SDK, so models can be compared on the same eval set.

### Consequences

- **Positive:** reports are verifiable, and the eval results become a public quality metric for the feature.
- **Positive:** shows production-grade AI practice (structured output, grounding, validation, evals), not just a chat box.
- **Negative:** generation is slower than plain streaming text, because validation happens before display. Mitigated by streaming claims one at a time as each one passes validation.
- **Negative:** eval runs cost API credits; they run only when the report feature changes.

---

## ADR-0005: Gradient-boosted trees (LightGBM) for the win-probability model

- **Status:** Accepted
- **Date:** 2026-12-30

### Context

ADR-0002 decided _where_ win probability runs (in the browser, ONNX in a Web Worker). This ADR decides _which kind of model_ it is.

Requirements that constrain the choice:

- **Calibration matters more than accuracy.** A "70%" must mean the team wins about 7 times in 10 (NFR-COR-04: expected calibration error ≤ 0.05, Brier score must not worsen between versions).
- **Small and fast.** Model file ≤ 1 MB (NFR-PERF-07); a full T20 series of about 240 predictions in ≤ 1.5 s and a what-if recalculation in ≤ 300 ms on a mid-range phone (NFR-PERF-04/05).
- **Tabular, low-dimensional input.** Cricsheet gives match state only: runs, wickets, legal balls bowled, target, overs limit, format and gender (ADR-0001). There is no player-quality or ball-tracking data.
- **Sensible behaviour.** More wickets in hand or fewer runs needed should never _lower_ the chasing team's chance. A model that sometimes says otherwise looks broken to users.
- **Explainable.** The "How is this calculated?" panel (FR-WP-08) must be honest and understandable.

Options considered:

| Option                                    | Strengths                                                                                                            | Weaknesses                                                                                                                |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| **Logistic regression**                   | Tiny, well calibrated, easy to explain                                                                               | Cannot capture strong interactions (e.g. wickets matter far more late in a chase); underfits                              |
| **Gradient-boosted trees (LightGBM)**     | Strong on tabular data, captures interactions, supports **monotonic constraints**, small model files, fast inference | Raw scores need calibration; less trivially explainable than a linear model                                               |
| **Neural network (MLP)**                  | Flexible                                                                                                             | Needs more data and tuning for little gain on a handful of features; monotonicity is hard to guarantee; harder to explain |
| **Simulation (ball-by-ball Monte Carlo)** | Intuitive, supports what-if naturally                                                                                | Thousands of simulated innings per prediction; too slow on phones for the performance budget                              |

### Decision

1. **Model type:** LightGBM gradient-boosted decision trees, binary classification (does the batting team win?).
2. **Two models, one per innings:**
   - _First innings:_ features include runs, wickets, legal balls remaining, current run rate, overs limit, format, gender.
   - _Second innings (chase):_ features include runs needed, wickets in hand, balls remaining, required run rate, target, overs limit, format, gender.

   Club matches use the same models with their own overs limit (10–50 overs) as an input.

   Format is a feature rather than a reason for separate models, because one-day and T20 chases share most of their dynamics. Separate per-format models will be introduced only if per-format calibration fails NFR-COR-04 (see OQ-2).

3. **Monotonic constraints:** in the chase model, win probability must not decrease as wickets in hand or balls remaining increase, and must not increase as runs needed increase. Equivalent constraints apply in the first-innings model.
4. **Calibration:** raw outputs are calibrated on a separate, later time window (Platt scaling, or isotonic regression if it improves calibration error). The calibration step is exported inside the ONNX graph where the converter supports it; otherwise it is applied as a small lookup table in the domain layer, versioned together with the model.
5. **Baseline:** a logistic regression is trained on the same split. LightGBM is only accepted if it beats the baseline on Brier score and log loss while meeting the calibration target. Both results are published in the README.
6. **Export:** trained in Python, exported with `onnxmltools` to ONNX, and checked in CI: predictions from the ONNX file must match the Python model to 4 decimal places on a fixture set.
7. **Size budget:** tree count and depth are capped so each model stays well under 500 KB, keeping both within the 1 MB budget.

### Consequences

- **Positive:** strong accuracy on tabular data with small, fast models that meet the performance budget comfortably.
- **Positive:** monotonic constraints remove absurd predictions, which matters a lot for user trust and for the what-if feature.
- **Positive:** the baseline comparison and published calibration results make the model's quality visible to reviewers, not just claimed.
- **Positive:** feature importances give honest, plain-language material for the "How is this calculated?" panel.
- **Negative:** two models plus calibration add pipeline complexity and more artefacts to version.
- **Negative:** trees produce step-shaped outputs; very small changes in state can leave probability unchanged. Acceptable for cricket, where state changes in whole runs and balls.
- **Risk:** ONNX Runtime Web must support the tree-ensemble operators used by the exported model on every target browser, including mobile Safari. **A spike verifying this on iOS and Android comes before any model tuning.** If it fails, the fallback is to export the trees to a compact JSON format and evaluate them in a small TypeScript function in the worker.
- **Club cricket:** the models are trained on professional matches, where scoring rates, extras and collapses differ from club cricket, and overs limits such as 35 or 40 sit between the trained T20 and one-day formats. The UI labels WP for club matches accordingly (FR-WP-05), and Phase 2 recalibrates the calibration step on completed club matches (FR-P2-05) before considering a club-specific model.

---

## ADR-0006: Scoring is event-sourced and offline-first

- **Status:** Accepted
- **Date:** 2026-12-30

### Context

Club scorers often stand at grounds with weak or no mobile signal. A scoring app that needs the network for every ball will fail exactly when it matters, and a single lost ball makes the whole scorecard wrong. Scorers also make mistakes and need to correct balls many overs later. Meanwhile, the debrief and what-if features need to recalculate a match from any point.

Options considered:

1. **Online CRUD:** each ball updates rows in the database (scores, figures). Simple, but fails offline, and corrections must update many derived numbers consistently.
2. **Local-first sync engine** (a CRDT or a third-party sync service): powerful, but heavy, adds a dependency, and multi-writer merging is unnecessary when only one scorer writes.
3. **Event sourcing with a local outbox:** every action is an immutable event; state is computed by folding events in the domain layer; events are saved on the device first and synced to an append-only table.

### Decision

1. **Events are the source of truth.** Each scoring action becomes a typed, schema-validated event (`delivery_recorded`, `delivery_corrected`, `delivery_undone`, `innings_ended`, …). Scorecards, statistics and win-probability inputs are always derived by folding the events with the pure domain layer (ADR-0003). Nothing derived is stored as truth.
2. **Save first, sync later.** The client writes each event to IndexedDB (Dexie) before confirming it in the UI, then an outbox sends pending events in order, retrying with exponential backoff, whenever the device is online (on reconnect, on app open, and periodically).
3. **Idempotent and ordered.** Each event has a client-generated ULID and a per-match sequence number. The server inserts with "on conflict do nothing" on the id and rejects out-of-order sequence numbers, returning the expected number so the client can resync.
4. **One writer per match.** A scoring lock (ADR-0007) allows exactly one device to append events. Handover transfers the lock only after the new device has all synced events. This removes the need for merge logic.
5. **Corrections are events.** Undo and corrections never modify past events; the fold applies them. The full history stays auditable.
   - `delivery_undone` can take back any scoring event, not only a ball.
   - One `delivery_corrected` can change several balls at once, because some mistakes (the wrong batter given out) only make sense when the balls after them change too.
   - A correction that later balls contradict is refused, and the error names the ball. Bowler limits apply to new balls only, so the scorecard can show what really happened.
   - The scoring screen uses this to change what went wrong because of the corrected ball: the batters of the rest of the over, up to the next wicket, and the bowler of the whole over. If someone else stayed in, later balls get that name. The scorer sees every change before saving.
   - Batters are part of each recorded ball. In the domain, correcting the runs of an old ball does not swap the batters of later ones.
   - When the scorer swaps the ends by hand, no event is needed: the next ball says who faced. Until then the device remembers the swap.
6. **Events hold player ids, never names.** Names are looked up when they are shown, so consent (FR-CL-04) applies to past events as well.
7. **Schemas live beside the domain.** The domain may not import packages (ADR-0003), so it defines the event types and `src/shared/match-events` holds the versioned Zod schemas. The compiler checks that both agree.
8. **Sync uses API routes, not server actions.** The address of a server action changes with every release, so a phone that was offline during one could not send its balls. A route stays the same, and a request that hangs on a weak signal can be stopped and sent again.
9. **Balls are never thrown away.** If another device went on without the unsent balls of this one, this device keeps them apart when it takes over again, and says how many there are.
10. **The setup is fixed once a device takes the lock.** The match may then start without a connection, based on the rules and line-ups the device has loaded. Before the first ball the device can give the lock back.
11. **Same model everywhere.** The scorer's device, viewers' browsers, the server (for reports) and the demo (ADR-0001) all fold the same events with the same code.

### Consequences

- **Positive:** scoring works with no signal, and confirmed balls survive reloads, crashes and dead batteries.
- **Positive:** corrections, undo, replay and what-if all fall out of the same mechanism: what-if is simply folding the events with one changed.
- **Positive:** a complete, auditable history of every match; easy to export and back up.
- **Negative:** state must be recomputed by folding; for a 50-over match (about 600 events) this is fast, and memoised per event index on the client.
- **Negative:** event schemas must be versioned forever; old events must remain readable (DR-03).
- **Negative:** iOS can evict website storage under pressure. Mitigated by requesting persistent storage, syncing as soon as possible, and warning on low storage.
- **Finding (storage test, 2026-12-30):** Dexie works in WebKit 27 and Chromium 161 on a computer. Saving one ball takes 15 ms and 1 ms (median), well within NFR-PERF-01, and confirmed balls survive a reload while saving and closing the browser. Chromium confirms before the data is on the disk unless asked for strict durability, so the app asks for it. WebKit has no vibration, so haptics (FR-SC-13) are only for Android. On an iPhone (iOS 27.3) saving one ball takes 1 ms (median) and 12 ms at most. Still open: a real Android phone, and persistent storage, which browsers only offer on secure addresses.
- **Testing obligation:** automated fault-injection tests (offline periods, reloads mid-over, duplicate sends, out-of-order delivery, lock handover) must prove zero loss and zero duplication (NFR-REL-01).

---

## ADR-0007: Supabase (Postgres, Auth, Realtime) with Drizzle and row-level security

- **Status:** Accepted
- **Date:** 2026-12-30

### Context

The club-first product needs a database, sign-in, role-based access per club, and live updates to viewers within seconds. Constraints: €0 running cost for the pilot (CON-1), EU data hosting (CON-2), one developer (CON-6), and hosting on Vercel, where serverless functions can't hold long-lived WebSocket connections.

Options considered:

| Option                                                                   | Strengths                                                                                                                           | Weaknesses                                                                               |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Postgres (e.g. Neon) + separate auth library + separate realtime service | Flexible, best-of-breed parts                                                                                                       | Three services to configure, secure and keep within free tiers                           |
| Payload CMS (as in the ECC projects)                                     | Familiar, admin UI included                                                                                                         | Built for content, not high-frequency event data and realtime                            |
| Firebase                                                                 | Realtime and offline built in                                                                                                       | Not SQL, harder to model cricket statistics, weaker fit with Drizzle and Postgres skills |
| **Supabase**                                                             | Postgres, Auth (magic links), Realtime and Storage in one free tier, EU regions, row-level security, local development with the CLI | Free projects can pause after inactivity; some vendor coupling                           |

### Decision

1. **Supabase** (EU region) provides Postgres, Auth (email magic links), Realtime and Storage (for weekly event exports).
2. **Drizzle ORM** defines the schema in TypeScript and generates versioned SQL migrations. Migrations are the only way to change the schema (DR-07).
3. **Row-level security on every club-data table.** Policies are written in SQL migrations, based on the user's membership and role in the row's club. The anon role can read only public matches and their events. Policies are tested in CI against a local Supabase instance, for every role and for cross-club access (NFR-SEC-01).
4. **Writes go through server actions**, which validate input with Zod, check the role again and use the user's session. The service-role key is used only in tightly scoped server code, if at all, and never reaches the client.
5. **Scoring lock** is a row per match (holder user and device), changed only through a database function that checks the role, so a handover is atomic.
6. **Realtime:** viewers subscribe to inserts on `match_events` for one match, through Supabase Realtime, which respects RLS. If the realtime connection drops, the client falls back to polling every 10 seconds until it reconnects.
7. **Supabase access is wrapped** behind small repository modules in each feature's `server/` folder, so the rest of the code does not depend on Supabase directly.
8. **Closed by default.** Tables and functions are only reachable where a migration grants it, column by column where needed: token hashes, and who recorded an event on which device, are never readable.
9. **Names reach the public only through `match_lineup()`**, which leaves out names without consent (FR-CL-04). Opposition players were never asked, so the public sees their initials.
10. **The database guards the event log itself:** a trigger accepts an event only from the device with the lock, and only with the next sequence number. Nobody can change or delete events, the server included.
11. **Taking over the lock** needs a device that has all synced events, but not the old device, whose battery may be flat (US-9).
12. **Sign-in links open a page with a button.** Email scanners open every link they find, which would use up a link that signs in directly.
13. **Users export and delete their own data through database functions** that only know the signed-in user, so the app needs no service-role key for it.
14. **An invitation needs two things:** its secret link, and a sign-in with the invited address. A forwarded link is useless to anyone else. Accepting it is a database function too.
15. **The product owner creates clubs** with `private.create_club()` in the SQL editor of the project. It returns the invitation link for the first admin (FR-AC-06).
16. **Admins send invitation links themselves** for now, in any app they like. Sending them by email follows with the email service that sign-in needs before real clubs join.
17. **A match and its line-ups are saved together** by `save_match()`, so there is never half a match. Once a match has events, its team, rules, toss and line-ups can't change, because the events describe what was played. Details such as the ground, and the names of opponents, can still be corrected.

### Consequences

- **Positive:** one free, EU-hosted service covers data, sign-in and live updates; fewer moving parts for one developer.
- **Positive:** security is enforced in the database, not only in application code; a bug in a route can't leak another club's data.
- **Positive:** Postgres and SQL make cricket statistics (Phase 2 career stats) straightforward.
- **Negative:** coupling to Supabase Auth and Realtime. Limited by the repository wrappers; the data itself is plain Postgres and portable.
- **Negative:** free-tier limits (database size, realtime connections, project pausing). Monitored; the pilot fits comfortably; upgrade or move if usage grows.
- **Negative:** RLS policies are code that can be wrong. Mitigated by policy tests in CI for every table and role.

---

# Part 4: Engineering and design handbook

How Overpoint is designed, built, reviewed and shipped. These rules apply to every pull request. Where a rule can be enforced by a tool, it is, so reviews can focus on design and behaviour instead of style.

## 1. Design system: modern from fonts to loading

### 1.1 Typography

- **UI font:** [Geist Sans](https://github.com/vercel/geist-font), variable, self-hosted through `next/font` (no layout shift, no request to a font CDN).
- **Numbers and code:** Geist Mono for scores, overs and probabilities, always with `tabular-nums` so digits don't jump during replay.
- **Scale:** a fluid type scale with `clamp()` tokens (`--text-xs` … `--text-4xl`), so headings scale smoothly between phone and desktop without breakpoint jumps.
- **Rules:** maximum two font families; no font weights outside the token set; line length 60–75 characters for reading text.

### 1.2 Colour, space and shape

- All values come from tokens in Tailwind CSS v4 `@theme` (see NFR-VIS-01). Colours use **OKLCH**, so light and dark palettes keep consistent contrast and hue.
- One brand accent, neutral surfaces, semantic colours, and a colour-blind-safe pair for the two teams.
- Spacing on a 4 px grid; radius and shadow tokens with three steps each (`sm`, `md`, `lg`). Nothing in between.

### 1.3 Motion

- [Motion](https://github.com/motiondivision/motion) (formerly Framer Motion) for component animation, using shared presets (`spring.snappy`, `spring.gentle`, `fade`, `slideUp`) defined once in `shared/ui/motion`.
- The **View Transitions API** for page-level transitions (match card → scoreboard).
- Durations and easings are tokens; every animation respects `prefers-reduced-motion`.
- Motion explains change (a score ticking up, the chart marker moving). It is never decoration.

### 1.4 Loading: fast, then smooth

Loading is designed, never a spinner on a blank page.

| Situation                                | Pattern                                                                                                                           |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Route loads                              | Next.js streaming with `loading.tsx` and **skeletons that match the final layout exactly** (no layout shift when content arrives) |
| Parts of a page load at different speeds | Separate `<Suspense>` boundaries: scoreboard first, chart when the worker is ready, AI report last                                |
| Win probability computing                | Chart axes and empty frame shown immediately; the line draws in as results arrive                                                 |
| Navigation                               | `<Link>` prefetching, so a match usually opens instantly                                                                          |
| AI report                                | Claims stream in one by one, each with a subtle fade                                                                              |
| User action                              | Optimistic UI where safe (e.g. a what-if change updates the scoreboard immediately while probabilities recalculate)               |
| Scoring offline                          | Each ball is confirmed instantly from the local store; a sync-status chip shows "All saved" or the number waiting                 |
| Live page                                | Scorecard renders on the server for a fast first paint, then realtime updates animate in                                          |
| Slow network                             | Skeletons after 150 ms only, to avoid flashing on fast connections                                                                |

### 1.5 Libraries

Chosen for quality, accessibility, active maintenance and small bundle size. Adding a new dependency requires a short note in the pull request explaining why existing ones are not enough.

| Need                     | Library                                                                                                                   | Why                                                                                                                        |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| UI primitives            | [Radix UI](https://github.com/radix-ui/primitives) via [shadcn/ui](https://github.com/shadcn-ui/ui)                       | Accessible, unstyled primitives; shadcn components are copied into `shared/ui` and owned by us, not a black-box dependency |
| Component variants       | [class-variance-authority](https://github.com/joe-bell/cva) + [tailwind-merge](https://github.com/dcastil/tailwind-merge) | Typed variants (`size`, `tone`) instead of string concatenation                                                            |
| Icons                    | [Lucide](https://github.com/lucide-icons/lucide)                                                                          | Consistent, tree-shakable                                                                                                  |
| Charts                   | [visx](https://github.com/airbnb/visx) (D3 scales and shapes as React components)                                         | Full control for a custom, branded probability chart without fighting a charting library's defaults                        |
| Tables                   | [TanStack Table](https://github.com/TanStack/table)                                                                       | Headless, typed batting and bowling cards                                                                                  |
| Command palette / search | [cmdk](https://github.com/pacocoursey/cmdk)                                                                               | Fast keyboard-first match search (⌘K)                                                                                      |
| Toasts                   | [Sonner](https://github.com/emilkowalski/sonner)                                                                          | Accessible, minimal notifications                                                                                          |
| URL state                | [nuqs](https://github.com/47ng/nuqs)                                                                                      | Type-safe search params for filters, deep links (`?ball=2.14.3`) and shared what-if scenarios                              |
| Client state             | [Zustand](https://github.com/pmndrs/zustand)                                                                              | Small stores per feature slice for replay and scenario state                                                               |
| Database and auth        | [Supabase](https://github.com/supabase/supabase) (`@supabase/ssr`, `supabase-js`)                                         | Postgres, magic-link auth, realtime and storage in one EU-hosted free tier (ADR-0007)                                      |
| ORM and migrations       | [Drizzle ORM](https://github.com/drizzle-team/drizzle-orm)                                                                | Typed schema in TypeScript, generated SQL migrations                                                                       |
| Offline storage          | [Dexie](https://github.com/dexie/Dexie.js)                                                                                | Typed IndexedDB for the event store and outbox (ADR-0006)                                                                  |
| PWA                      | [Serwist](https://github.com/serwist/serwist)                                                                             | Service worker for Next.js: app shell offline, installable app                                                             |
| Event ids                | [ulid](https://github.com/ulid/javascript)                                                                                | Sortable, client-generated unique ids for idempotent sync                                                                  |
| Validation               | [Zod](https://github.com/colinhacks/zod)                                                                                  | One schema → runtime validation and TypeScript types                                                                       |
| i18n                     | [next-intl](https://github.com/amannn/next-intl)                                                                          | Typed messages, App Router support                                                                                         |
| AI                       | [Vercel AI SDK](https://github.com/vercel/ai)                                                                             | Provider-agnostic streaming and structured output                                                                          |
| ML in the browser        | [ONNX Runtime Web](https://github.com/microsoft/onnxruntime)                                                              | ADR-0002, ADR-0005                                                                                                         |
| Worker messaging         | [Comlink](https://github.com/GoogleChromeLabs/comlink)                                                                    | Call worker functions like async functions, no hand-written message protocols                                              |
| Errors                   | [Sentry](https://github.com/getsentry/sentry-javascript)                                                                  | NFR-REL-05                                                                                                                 |

**Reference repositories** for architecture and patterns: [bulletproof-react](https://github.com/alan2207/bulletproof-react) (feature-based structure), [shadcn/ui](https://github.com/shadcn-ui/ui) (component API style), and the official [Next.js examples](https://github.com/vercel/next.js/tree/canary/examples).

---

## 2. Branching strategy

**Trunk-based development with short-lived branches** (GitHub Flow).

- `main` is always deployable and protected: no direct pushes, all required checks must pass, linear history.
- Every change happens on a short-lived branch from `main`, ideally merged within 1–2 days.
- Pull requests are **squash-merged**, so each PR becomes one Conventional Commit on `main`.
- Every PR gets a **Vercel preview deployment**; E2E and Lighthouse checks run against it.
- Unfinished features are merged behind a **feature flag** rather than kept on a long-lived branch.
- Releases are tags on `main` created by release-please (see §5). No `develop` or `release/*` branches.

_Why not GitFlow?_ It suits products with scheduled, versioned releases. A continuously deployed web app with one developer gains nothing from long-lived branches except merge conflicts.

### Branch names

`<type>/<issue-number>-<short-kebab-description>`

```
feat/12-offline-scoring-outbox
fix/31-wide-ball-counts-as-legal-delivery
refactor/40-extract-innings-state-machine
docs/44-adr-0006-scenario-encoding
chore/52-upgrade-next
spike/58-onnx-trees-on-ios-safari
```

Types match the commit types below. Every branch links to a GitHub issue.

---

## 3. Commit messages

**[Conventional Commits](https://www.conventionalcommits.org)**, enforced by commitlint in a Git hook and on the PR title.

```
<type>(<scope>): <imperative summary, lower case, no full stop, ≤ 72 chars>

<body: what and why, not how — wrapped at 100 chars>

<footer: Closes #12 | BREAKING CHANGE: …>
```

- **Types:** `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `build`, `ci`, `chore`, `revert`
- **Scopes:** the feature slices and layers: `auth`, `club-admin`, `match-setup`, `scoring`, `live-scorecard`, `win-probability`, `debrief`, `match-report`, `demo`, `domain`, `db`, `ui`, `data`, `model`, `ci`

Good:

```
feat(scoring): save each ball to the device before confirming it
fix(domain): count runs off a no-ball towards the batter, not as byes
feat(debrief): recalculate win probability after an edited delivery
refactor(ui): extract ScoreCell from batting and bowling cards
docs(adr): record LightGBM as the win-probability model
```

Bad: `fixed stuff`, `WIP`, `update`, `changes after review`.

Commit small, logical steps. Each commit on a branch should build and pass tests.

---

## 4. Naming conventions

| Thing                  | Convention                              | Example                                                     |
| ---------------------- | --------------------------------------- | ----------------------------------------------------------- |
| Files and folders      | `kebab-case`                            | `win-probability-chart.tsx`, `innings-state.ts`             |
| React components       | `PascalCase`, named export              | `export function WinProbabilityChart()`                     |
| Hooks                  | `use` + noun/verb                       | `useReplayControls`, `useWinProbability`                    |
| Functions              | verb first                              | `applyDelivery`, `findTurningPoints`, `formatOvers`         |
| Booleans               | `is` / `has` / `can` / `should`         | `isLegalDelivery`, `hasTarget`, `canUndo`                   |
| Event props / handlers | `on…` props, `handle…` implementations  | `onDeliverySelect` → `handleDeliverySelect`                 |
| Types and interfaces   | `PascalCase`, no `I` prefix             | `MatchState`, `Delivery`, `Prediction`                      |
| Zod schemas            | `camelCase` + `Schema`                  | `deliverySchema`; type via `z.infer<typeof deliverySchema>` |
| Constants              | `SCREAMING_SNAKE_CASE`                  | `BALLS_PER_OVER`, `TURNING_POINT_MIN_SWING`                 |
| Enums                  | string-literal unions instead of `enum` | `type Format = 'T20' \| 'ODI'`                              |
| Tests                  | next to the code, `*.test.ts(x)`        | `innings-state.test.ts`                                     |
| Stories                | next to the component, `*.stories.tsx`  | `score-cell.stories.tsx`                                    |
| E2E tests              | `e2e/<feature>.spec.ts`                 | `e2e/what-if.spec.ts`                                       |
| CSS tokens             | `--<category>-<name>-<step>`            | `--color-team-a`, `--space-4`                               |

Use the cricket term, not an invented one (`delivery`, `innings`, `over`, `extras`), and no abbreviations except standard ones (`rrr`, `wp` only inside the domain where defined in the glossary).

---

## 5. CI/CD pipeline

GitHub Actions, with pnpm caching. Jobs run in parallel where possible; the PR can only merge when all required checks are green.

```
Pull request
├─ quality (parallel)
│   ├─ format check (Prettier)
│   ├─ lint (ESLint: typescript-eslint strict, jsx-a11y, Tailwind rules)
│   ├─ type check (tsc --noEmit)
│   ├─ architecture rules (dependency-cruiser)
│   └─ unused code and dependencies (Knip)
├─ unit tests (Vitest) + coverage gate (domain 100% branches)
├─ database: migrations apply cleanly + RLS policy tests (local Supabase)
├─ build
├─ Storybook build + visual tests
├─ preview deploy (Vercel)
│   ├─ E2E (Playwright: desktop, iPhone, Android, incl. offline scoring) + axe
│   └─ Lighthouse CI (performance budgets)
├─ AI report evals          ← only when match-report/** changes
└─ model checks             ← only when model/** changes (ONNX parity, calibration)

Merge to main (squash)
├─ database migrations applied to production
├─ production deploy (Vercel)
├─ Sentry release + source map upload
└─ release-please updates its release PR (version + CHANGELOG from commits)

Merge the release PR
└─ Git tag + GitHub release + Storybook published
```

Supporting tools:

- **Git hooks** (Lefthook): format and lint staged files, commitlint on commit messages. Hooks are fast (< 5 s); the full checks run in CI.
- **[release-please](https://github.com/googleapis/release-please):** semantic versions and changelog generated from Conventional Commits.
- **[Renovate](https://github.com/renovatebot/renovate):** weekly grouped dependency updates, auto-merged for patch versions when all checks pass.
- **Templates:** issue templates (bug, feature, ADR proposal) and a PR template with a checklist (tests, stories, translations, accessibility, ADR if needed, screenshots for UI changes).
- **CODEOWNERS and branch protection** on `main`.

---

## 6. Clean code and reusability

### 6.1 Layers of reuse

Code is written once, at the lowest layer where it makes sense, and composed upwards:

```
domain/            pure cricket logic         → used by scoring, live scorecard, debrief, reports, model features
shared/lib/        generic utilities          → formatting, number helpers, result types
shared/ui/         design system primitives   → Button, Card, Tabs, Skeleton, Tooltip, Chart parts
shared/ui/cricket/ reusable cricket UI        → ScoreCell, BallMarker, OverStrip, TeamBadge, ProbabilityBar, ScoringPad, FieldDiagram, SyncStatus
features/*/        feature compositions       → assemble the above; contain no reusable primitives
app/               routes                     → compose features only
```

If a component or function is needed in a second feature, it moves down a layer, never gets copied.

### 6.2 Component rules

- **Variants, not copies.** One `Button` with typed `variant` and `size` (via cva), not `PrimaryButton`, `SmallButton`, `DangerButton`.
- **Composition over configuration.** Prefer compound components (`<Scoreboard.Root>`, `<Scoreboard.Target>`) and `children` over components with 15 props.
- **`asChild` pattern** (Radix Slot) so links and buttons share styles without wrapper elements.
- **Logic in hooks, markup in components.** Components render; hooks (`useReplayControls`) hold behaviour and are tested separately.
- **Server components by default;** `"use client"` only for interactive leaves.
- **One component per file**, under ~150 lines. Bigger means it should be split.
- Every shared component has a story, a test for its behaviour, and accessible defaults.

Example of the expected style:

```tsx
// shared/ui/button.tsx
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors focus-visible:outline-2 disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-accent text-on-accent',
        ghost: 'hover:bg-surface-2',
        danger: 'bg-danger text-on-danger',
      },
      size: { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4', lg: 'h-12 px-6 text-lg' },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ variant, size, asChild, className, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
```

### 6.3 Code rules

- **Single source of truth:** types come from Zod schemas (`z.infer`), colours from tokens, copy from translation files, constants from one `constants.ts` per layer. Nothing is defined twice.
- **Pure functions first.** Side effects (fetching, storage, workers, analytics) live at the edges of a feature, never in the domain.
- **Small functions** with one job; early returns instead of nested `if`s; no boolean flag parameters that switch behaviour (split the function instead).
- **No magic numbers or strings:** `BALLS_PER_OVER`, not `6`.
- **Explicit errors:** expected failures return typed results (`{ ok: false, error }`); exceptions are for bugs. No empty `catch` blocks.
- **Immutable data:** never mutate state or props; domain functions return new objects.
- **No premature abstraction:** extract on the **second** real use and generalise on the third (rule of three). A wrong abstraction is worse than a little duplication.
- **Comments explain why,** not what. If code needs a comment to explain what it does, rename or split it.

### 6.4 Enforced by tools

| Rule                                               | Tool                                             |
| -------------------------------------------------- | ------------------------------------------------ |
| Layer and slice boundaries                         | dependency-cruiser                               |
| No hard-coded colours or arbitrary Tailwind values | ESLint (Tailwind plugin)                         |
| No `any`, no unused variables, strict null checks  | TypeScript strict + typescript-eslint            |
| Function complexity, file length, max parameters   | ESLint (`complexity`, `max-lines`, `max-params`) |
| Accessibility mistakes in JSX                      | eslint-plugin-jsx-a11y + axe in E2E              |
| Dead code and unused dependencies                  | Knip                                             |
| Duplicated code blocks                             | jscpd in CI (warning threshold)                  |
| Formatting                                         | Prettier (with Tailwind class sorting)           |
| Commit and PR title format                         | commitlint                                       |

### 6.5 Code review checklist

- Does it solve the issue, and only that?
- Is anything duplicated that already exists in `domain`, `shared/lib` or `shared/ui`?
- Are names clear, using cricket terms from the glossary?
- Are loading, empty and error states handled and designed?
- Tests, stories and translations included? Accessible with keyboard and screen reader?
- Any new dependency justified? Any decision that needs an ADR?
- AI-generated code reviewed line by line, with tests proving it works?
