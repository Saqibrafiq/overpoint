# Overpoint

Replay T20 and one-day cricket matches ball by ball, with win probability, turning points and what-if scenarios.

> Early development. Ball-by-ball data comes from [Cricsheet](https://cricsheet.org).

## Getting started

Requires Node.js 24 and pnpm (`corepack enable`).

```bash
pnpm install
pnpm dev
```

Then open http://localhost:3000.

## Checks

```bash
pnpm check      # formatting, lint, types, architecture rules, unused code and unit tests
pnpm dupes      # duplicate-code report
pnpm test       # unit tests in watch mode
pnpm test:e2e   # browser tests; run `pnpm exec playwright install chromium webkit` once first
pnpm storybook  # component library at http://localhost:6006
```

Git hooks format and lint staged files, and commit messages follow [Conventional Commits](https://www.conventionalcommits.org).
