# Overpoint

Live scoring for cricket clubs: score a match ball by ball on a phone, even without signal, share a live scorecard, and look back at the turning points afterwards.

> Early development. So far you can browse and replay professional matches from [Cricsheet](https://cricsheet.org), which later become the demo. The rules and events of club matches are in place; scoring them comes next.

The full plan is in [docs/Overpoint.md](docs/Overpoint.md).

## Getting started

Requires Node.js 24 and pnpm (`corepack enable`).

```bash
pnpm install
pnpm data:build  # once, see Match data
pnpm dev
```

Then open http://localhost:3000.

## Match data

```bash
pnpm data:build  # downloads the source files once (about 50 MB) and writes public/data
```

The app and the browser tests need these files. The build covers men's and women's T20 and one-day internationals and the IPL, up to the snapshot date in `data/pipeline/config.ts`. It replays every match and fails if a replay doesn't give the recorded result. A few source files contradict themselves; they are left out and listed in the same file with the reason.

The data is published by [Cricsheet](https://cricsheet.org) under the [Open Data Commons Attribution License](https://opendatacommons.org/licenses/by/1-0/).

## Checks

```bash
pnpm check      # formatting, lint, types, architecture rules, unused code and unit tests
pnpm dupes      # duplicate-code report
pnpm test       # unit tests in watch mode
pnpm test:e2e   # browser tests; run `pnpm exec playwright install chromium webkit` once first
pnpm storybook  # component library at http://localhost:6006
```

Git hooks format and lint staged files, and commit messages follow [Conventional Commits](https://www.conventionalcommits.org).
