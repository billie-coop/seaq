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

| Workspace                                    | Description                                                                                                                                                                                                                       |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`packages/core`](./packages/core)           | The published `@billie-coop/seaq` library.                                                                                                                                                                                        |
| [`packages/test-data`](./packages/test-data) | Shared fixtures (contacts, cities, books) consumed by tests and the docs site. Not published.                                                                                                                                     |
| [`apps/website`](./apps/website)             | Docs site with an interactive playground comparing seaq against fuzzysort, Fuse.js, MiniSearch, uFuzzy, and Lunr — including bring-your-own-JSON data. Live at [billie-coop.github.io/seaq](https://billie-coop.github.io/seaq/). |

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
bun run check       # vp check: Oxlint and Oxfmt
bun run dev         # build core in watch mode + run the docs site
```

Benchmarks live in `packages/core/test/perf`:

```bash
cd packages/core
bun run benchmark   # all benchmarks, or pass a file
bun run bench:save  # save benchmark JSON keyed by commit short SHA
```

## Releasing

Releases run through [charlotte](https://github.com/billie-coop/charlotte), Billie Co-op's release tool, and publish from GitHub Actions via [npm trusted publishing](https://docs.npmjs.com/trusted-publishers), with provenance and no npm token. Its config, change files and deploy records are in `.charlotte/`.

1. A pull request that changes `packages/core` adds a change file: `bun run charlotte add seaq:patch --note "…"` (`minor`, `major`, or `none` for a change users won't notice). The note is what users read in the changelog and the GitHub release. CI's **Change files** check fails without one. `bun run pack:dry-run` shows what ships.
2. Merge to `main`. There's no version-bump pull request: charlotte cuts the version.
3. Run the **Release** workflow (`.github/workflows/release.yml`) from `main`. It's a dry run by default, which pushes and publishes nothing; with no change file pending it cuts a test patch, so a change to the release setup alone can be tried from its branch. When that passes, run it again with **dry-run** unticked. A major release also needs **major** ticked.

The workflow runs charlotte's release action: `verify`, then `charlotte version` (the version in `packages/core/package.json` and the root `package.json`, a `packages/core/CHANGELOG.md` section, the change files used up), `charlotte commit` and `charlotte push` (the release commit and its `v<version>` tag on `main`) and `charlotte release` (the GitHub release, with the changelog section as its notes). Then it deploys the release to its two targets, in `.charlotte/config.json`:

- `npm` (charlotte's `charlotte-npm publish`): builds the package, strips `devDependencies`, which use Bun's `workspace:` and `catalog:` protocols, packs with Bun, checks that no such version is left in the packed `package.json`, installs the tarball in an empty project, imports it as ESM and CommonJS and checks that both give the `seaq` function, then publishes it with npm. Pre-releases (`x.y.z-rc.1`) go to the `next` dist-tag and stable versions to `latest`.
- `docs` (charlotte's `charlotte-github run-workflow`): runs `docs.yml` at the release tag and waits, so the docs site and playground match what's on npm.

charlotte records each deploy in `.charlotte/deploys/seaq.json` on `main`; deploy only through `bun run charlotte deploy`, or the record goes stale. `bun run charlotte status` shows the version, the next release and the pending change files.

## License

MIT
