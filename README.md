# seaq

[![npm](https://img.shields.io/npm/v/@billie-coop/seaq?label=npm)](https://www.npmjs.com/package/@billie-coop/seaq)

Zero-dependency fuzzy search for JavaScript and TypeScript. One function, no setup, no index to manage. Works the same whether your list has 20 items or 20,000.

```typescript
import { seaq } from '@billie-coop/seaq';

seaq(contacts, 'john', { keys: ['name', 'email'] });
```

**[Docs & live playground →](https://billie-coop.github.io/seaq/)**

```bash
npm install @billie-coop/seaq
```

seaq 2.0 is published as `@billie-coop/seaq`. The unscoped `seaq` package (1.x) is deprecated; see the [CHANGELOG](./packages/core/CHANGELOG.md) to upgrade.

For installation, usage, and the full API see **[`packages/core/README.md`](./packages/core/README.md)** — that's also what ships on npm.

## Repo layout

This is a Bun workspaces monorepo.

| Workspace | Description |
|---------|-------------|
| [`packages/core`](./packages/core) | The published `@billie-coop/seaq` library. |
| [`packages/test-data`](./packages/test-data) | Shared fixtures (contacts, cities, books) consumed by tests and the docs site. Not published. |
| [`apps/website`](./apps/website) | Docs site with an interactive playground comparing seaq against fuzzysort, Fuse.js, MiniSearch, uFuzzy, and Lunr — including bring-your-own-JSON data. Live at [billie-coop.github.io/seaq](https://billie-coop.github.io/seaq/). |

Other docs:

- [BENCHMARKS.md](./BENCHMARKS.md) — performance methodology and numbers
- [WHY-SEAQ.md](./WHY-SEAQ.md) — when seaq is the right tool (and when it isn't)

## Development

Prerequisites: [mise](https://mise.jdx.dev), which installs the Node and Bun versions pinned in `mise.toml`. The published package supports Node 22+.

```bash
mise install
bun install
bun run verify      # everything CI runs: check, typecheck, test, coverage, build
bun run build       # build all packages
bun run test        # run all tests (vp test)
bun run coverage    # core unit tests; fails below 100% coverage of packages/core/src
bun run report      # comparison tables behind WHY-SEAQ.md (slow; not part of the tests)
bun run typecheck   # type-check the whole repo (tsc -b)
bun run check       # Biome lint and format check
bun run dev         # build core in watch mode + run the docs site
```

Benchmarks live in `packages/core/test/perf`:

```bash
cd packages/core
bun run benchmark   # all benchmarks, or pass a file
bun run bench:save  # save benchmark JSON keyed by commit short SHA
```

## Releasing

Releases publish from GitHub Actions via [npm trusted publishing](https://docs.npmjs.com/trusted-publishers) — no npm token.

1. In a PR, bump `version` in `packages/core/package.json` (and the root `package.json` to match) and add a `packages/core/CHANGELOG.md` entry. Run `bun run verify` and `bun run pack:dry-run` to check what ships.
2. Merge to `main`.
3. Run the **Release** workflow (`.github/workflows/release.yml`) from `main`. It's a dry run by default; when that passes, run it again with **dry-run** unticked.

The workflow publishes the committed version and never bumps it. It refuses to run if the tag `v<version>` or the npm version already exists. Prereleases (`x.y.z-rc.1`) go to the `next` dist-tag and stable versions to `latest`. Before publishing it strips `devDependencies`, which use Bun's `workspace:` and `catalog:` protocols, from the package, packs it with Bun, checks that no such version is left in the packed `package.json`, installs the tarball in an empty project and imports it, then publishes the tarball with npm. Then it creates the GitHub release with generated notes.

## License

MIT
