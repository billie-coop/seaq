# seaq

Text search for JavaScript, published as `@billie-coop/seaq`. This repo follows the
[Billie Co-op open-source stack](https://github.com/billie-coop/oss).

## Layout

- `packages/core`: the published library. Source in `src/`, tests in `test/`.
- `packages/test-data`: shared fixtures for tests and the site. Not published.
- `apps/website`: the docs site and playground, deployed to GitHub Pages.

## Commands

mise pins Node and Bun (`mise.toml`); Bun installs and runs scripts.

```bash
bun install
bun run verify      # check, typecheck, test, coverage and build: what CI runs
bun run check       # Biome lint and format check (check:fix to fix)
bun run typecheck   # tsc -b, TypeScript 7
bun run test        # vp test (Vitest, on Node)
bun run coverage    # core tests; fails below 100% coverage of packages/core/src
bun run build       # vp pack for core (ESM, CJS and types), vp build for the site
```

## Conventions

- Lint and format stay on Biome until Oxfmt reaches 1.0.
- Tests import from `vite-plus/test`, not `vitest`.
- `bunfig.toml` pins exact versions and only installs releases at least 14 days old.
- Keep 100% coverage of `packages/core/src`.
- The repo is public: commits and PRs carry no internal names or links.
- Releases run from `.github/workflows/release.yml`; see the README.
