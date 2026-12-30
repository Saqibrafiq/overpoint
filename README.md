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
pnpm check   # formatting, lint, types, architecture rules and unused code
pnpm dupes   # duplicate-code report
```

Git hooks format and lint staged files, and commit messages follow [Conventional Commits](https://www.conventionalcommits.org).
