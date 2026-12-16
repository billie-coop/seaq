# seaq

Text search for JavaScript, published as `@billie-coop/seaq`. This repo follows the
[Billie Co-op open-source stack](https://github.com/billie-coop/oss).

## Layout

- `packages/core`: the published library. Source in `src/`, tests in `test/`.
- `packages/test-data`: shared fixtures for tests and the site. Not published.
- `apps/website`: the docs site and playground, deployed to GitHub Pages with each release.
- `.charlotte/`: the release config, change files and deploy records for [charlotte](https://github.com/billie-coop/charlotte).

## Commands

mise pins Node and Bun (`mise.toml`); Bun installs and runs scripts.
Run Bun through mise (mise activated in your shell, or `mise x -- bun …`): a global Bun can be the wrong version.

```bash
bun install
bun run verify      # check, sync:check, typecheck, test, coverage and build: what CI runs
bun run check       # vp check: Oxlint and Oxfmt (check:fix to fix)
bun run sync        # serenity-now: workspace deps, tsconfig paths and references to match imports
bun run sync:check  # serenity-now --check: fails if they're out of sync
bun run typecheck   # tsc -b, TypeScript 7
bun run test        # vp test (Vitest, on Node)
bun run coverage    # core tests; fails below 100% coverage of packages/core/src
bun run build       # vp pack for core (ESM, CJS and types), vp build for the site
bun run charlotte status   # version, next release and pending change files
```

## Conventions

- Lint and format run through `vp check` (Oxlint and Oxfmt), configured in `vite.config.ts`.
- Tests import from `vite-plus/test`, not `vitest`.
- `bunfig.toml` pins exact versions and only installs releases at least 14 days old, apart from Billie Co-op's own `@billie-coop/charlotte`.
- serenity-now (`serenity-now.config.jsonc`) owns workspace dependencies in `package.json`, and `paths` and `references` to workspace packages in each project's `tsconfig.json`. After changing imports between workspaces, run `bun run sync` and commit what it changes; the root `tsconfig.json`'s list of projects stays by hand.
- Keep 100% coverage of `packages/core/src`.
- The repo is public: commits and PRs carry no internal names or links.
- A PR that changes `packages/core` adds a change file: `bun run charlotte add seaq:patch --note "…"` (`minor`, `major`, or `none`). The note is what users read in the changelog.
- Releases run through charlotte from `.github/workflows/release.yml`, by hand, dry run first; see the README. Never bump the version or edit the changelog's released sections by hand.
