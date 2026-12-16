# Seaq Benchmarks

All numbers in this document come from a single `vitest bench` run. Nothing is estimated or rounded for narrative purposes. For result quality (which library finds what a person wants), see [Result quality](./packages/core/README.md#result-quality) in the README.

> **Snapshot date:** 2026-12-16
> **Node.js:** v24.22.1 (Apple Silicon)
> **Vitest:** v5.1.1
> **Compared:** fuzzysort 4.0.2, Fuse.js 7.1, MiniSearch 7.2, uFuzzy 1.0.19, Lunr 2.3.9, seaq 1.1.5 (v1)

See [README.md](./packages/core/README.md) for API documentation.

---

## TL;DR

- **seaq v2** is 17% faster than v1 on 10K contacts (`596 vs 511 ops/s`). On 20K cities, v2 is 5-24% faster than v1 depending on query. v2 also ranks better and matches more (shorthand, swaps, accents, words in any order); the ranking work that made it rank better cost some of its speed lead over v1.
- **seaq indexes a list on its second search.** Repeated default searches of 10K contacts take 0.63 ms for `"nath fe"` with the index and 3.11 ms without it (4.9x). Strict searches (`fuzziness: 0`) reuse the index in 29 µs.
- **Cold start** (first search, nothing built): seaq is 3.0x faster than MiniSearch, 7.9x faster than Fuse.js and 19x faster than Lunr. fuzzysort (6.0x) and uFuzzy (5.4x) are faster than seaq. At its default threshold, fuzzysort returns 0 results for the benchmark query `"nath fe"`, so its time measures a fast rejection.
- **Repeated search on static data**: MiniSearch and Lunr answer word queries 357-2,278x faster than seaq's index. fuzzysort's `snapshot()` is 5.5x faster than seaq on `"na"` and 16x faster on simulated typing. uFuzzy, with no index, is faster than seaq's index on every query here. seaq's index is 1.3-4.9x faster than scanning, depending on the query.
- **Objects without keys** are slow: seaq matches each object against its JSON, and searching 10K contacts that way takes 21.6 ms, 14x slower than the same names as strings.
- **Nested data cold start**: seaq is 5.7-6.3x faster than MiniSearch and 7.3-8.2x faster than Fuse.js because it needs no data flattening or index build.
- **`includeMatches`** had no measurable cost in the unindexed search over 10K contacts, returning the top 10 results.
- **`limit: 10`** is 1.08x faster than returning every match and slicing the first 10.

---

## Test Environment

- **Datasets:**
  - 23 books from `@seaq/test-data/books.json` (classic Fuse.js test set)
  - 10,000 contacts from `@seaq/test-data/contacts-10k.json` (seeded PRNG, realistic names)
  - 20,000 cities from `@seaq/test-data/cities.json` (real-world cities)
  - 1K and 5K synthetic nested contacts (generated in `nested-arrays.bench.ts`)
- **seaq defaults:** `fuzziness: 0.2`, `limit: 10`, `threshold: 0.3`, and an index built on an array's second search.
- **Benchmark settings:**
  - The engine benchmarks in `seaq.bench.ts` (v1 vs v2, includeMatches, limit) pass `cache: false`, so every iteration scans the list, and most use `fuzziness: 0` for consistent measurement. The multi-word tests use `fuzziness: 0.2` to measure fuzzy overhead.
  - `realworld.bench.ts` uses seaq's defaults. A benchmark loop searches the same array over and over, so the `seaq` rows there use the index. The `seaq (no index)` rows pass `cache: false`, and cold-start rows pass `cache: false` so they measure a first search.
- **fuzzysort** runs with its defaults (`limit: 10`, `threshold: 0.5`). It has no typo tolerance and its threshold is stricter than seaq's, so it can return fewer results for the same query. The tables below give its result count where it returns nothing.

---

## v1 vs v2: 10K Contacts

Query: `"nath fe"`, keys: `['givenName', 'familyName']`, fuzziness: 0, no index.

| Variant | ops/s | mean (ms) | vs v1 |
|---------|------:|----------:|------:|
| v1 (published 1.1.5) | 511 | 1.96 | -- |
| v2 | 596 | 1.68 | +17% |

v2 is faster and also matches more: shorthand, adjacent swaps, accents and words in any order.

## v1 vs v2: 20K Cities

Keys: `['name', 'state']`, fuzziness: 0, no index.

| Query | v1 (ops/s) | v2 (ops/s) | v2 vs v1 |
|-------|----------:|----------:|---------:|
| `"san"` | 238 | 251 | +5% |
| `"new york"` | 247 | 306 | +24% |
| `"los ang"` | 257 | 306 | +19% |

---

## Single Search Performance by Library

These benchmarks include index build time. seaq runs with `cache: false`, and uFuzzy has no index. fuzzysort's prepared-target cache is cleared each iteration. Fuse.js, MiniSearch and Lunr build their index inside each iteration.

### 23 Books

Query: `"hi"`.

| Library | ops/s | mean (ms) |
|---------|-----:|---------:|
| uFuzzy | 209,834 | 0.005 |
| seaq | 153,889 | 0.006 |
| fuzzysort | 145,132 | 0.010 |
| MiniSearch | 42,327 | 0.024 |
| Fuse.js | 40,657 | 0.025 |
| Lunr | 5,436 | 0.20 |

On a tiny dataset, uFuzzy is fastest and seaq second, 1.4x behind. fuzzysort returns 0 results for `"hi"` at its default threshold (seaq returns 9). Index-based libraries pay their build cost on every call, which makes them 3.6x slower than seaq or more.

### 10K Contacts

Query: `"nath fe"`.

| Library | ops/s | mean (ms) |
|---------|-----:|---------:|
| uFuzzy | 4,743 | 0.21 |
| fuzzysort | 1,799 | 0.58 |
| seaq | 531 | 1.90 |
| MiniSearch | 104 | 9.62 |
| Fuse.js | 40 | 25.01 |
| Lunr | 32 | 31.30 |

seaq is 5.1x faster than MiniSearch and 13x faster than Fuse.js in cold-start scenarios. uFuzzy is 8.9x faster than seaq but requires pre-flattened string arrays. fuzzysort is 3.4x faster but returns 0 results for this query at its default threshold. Its best match scores 0.38, below the 0.5 cutoff.

### No-Keys Mode (10K items)

Without keys, seaq matches each object against its JSON, property names included.

| Mode | ops/s | mean (ms) |
|------|------:|----------:|
| String array (10K pre-joined strings) | 658 | 1.52 |
| Object array (10K contacts, all fields) | 46 | 21.63 |

Searching a plain string array is 14x faster, because each object is matched against its whole JSON representation. Any punctuation starts a word, so to rank word starts seaq reads every character of that JSON, on every row, at every search without an index (an index does it once per row). Pass `keys` when you can.

---

## 10 Consecutive Searches

Each iteration builds the index (or not) then searches 10 times. fuzzysort starts each iteration with a cleared cache, then reuses the targets it prepared on the first search. seaq runs with `cache: false` here, so it scans 10 times. With the default, the second search would build the index (see [Repeated Search on Static Data](#repeated-search-on-static-data-10k-contacts)).

### 23 Books

| Library | ops/s |
|---------|-----:|
| uFuzzy | 71,917 |
| fuzzysort | 42,490 |
| MiniSearch | 33,809 |
| seaq | 15,245 |
| Fuse.js | 5,391 |
| Lunr | 5,284 |

### 10K Contacts

| Library | ops/s |
|---------|-----:|
| uFuzzy | 466 |
| fuzzysort | 205 |
| MiniSearch | 104 |
| seaq | 61 |
| Lunr | 34 |
| Fuse.js | 5.0 |

seaq is 12x faster than Fuse.js. MiniSearch amortizes its index build and is 1.7x faster than seaq at this scale; uFuzzy is 7.6x faster.

---

## Repeated Search on Static Data (10K Contacts)

Each library's index is built once, outside the benchmark loop. For fuzzysort, that is an immutable `fuzzysort.snapshot()`. seaq uses the index it builds on a list's second search. `seaq (no index)` passes `cache: false` and scans every call. uFuzzy has no index and scans every call. This measures pure search throughput.

| Query | seaq | seaq (no index) | Fuse.js | fuzzysort | uFuzzy | MiniSearch | Lunr |
|-------|-----:|----------------:|--------:|----------:|-------:|-----------:|-----:|
| `"na"` (short) | 1,149 | 408 | 109 | 6,361 | 1,333 | 1,418,001 | 1,295,884 |
| `"nath fe"` (medium) | 1,579 | 322 | 46 | 11,763,054\* | 4,942 | 821,709 | 563,703 |
| `"natasha okeefe"` (long) | 325 | 250 | 18.0 | 5,116,983\* | 6,196 | 740,191 | 480,586 |

All values are ops/s. \* fuzzysort returns 0 results for these queries at its default threshold. Its snapshot rejects the whole dataset in well under a microsecond, so these numbers don't measure a real search.

seaq's index makes these searches 1.3-4.9x faster than scanning. The index keeps each item's prepared text and character classes. It skips candidates whose score bounds cannot reach the current cutoff, but still scores some candidates that ultimately fall outside the top 10. Non-ASCII characters share one class, so filtering is less selective for other scripts. A long fuzzy query like `"natasha okeefe"` can't rule out much, so it gains the least. With `fuzziness: 0`, the index answers `"nath fe"` in 29 µs (34,620 ops/s).

MiniSearch and Lunr are 357-2,278x faster than seaq here: an inverted index looks words up instead of scoring characters. fuzzysort is 5.5x faster on `"na"`. uFuzzy, which scans without an index, is faster than seaq's index on all three queries (1.2x on `"na"`, up to 19x on `"natasha okeefe"`). If your data is large and static and raw repeated-query speed matters most, use an indexed library.

### Simulated Typing (7 keystrokes: n -> na -> ... -> natasha)

| Library | ops/s |
|---------|-----:|
| MiniSearch | 194,350 |
| Lunr | 139,075 |
| fuzzysort | 2,533 |
| uFuzzy | 472 |
| seaq | 154 |
| seaq (no index) | 52 |
| Fuse.js | 12.0 |

Each iteration runs 7 searches. seaq's index makes typing 3.0x faster than scanning, at 0.93 ms per keystroke. fuzzysort is 16x faster than seaq: its snapshot only re-checks the previous query's matches when the query grows by a keystroke. seaq does the same only with `fuzziness: 0`, because a typo-tolerant search can match items the previous query didn't. uFuzzy is 3.1x faster.

---

## Cold Start: Build + Search (10K Contacts)

This is the realistic first-search scenario: user loads a page with 10K items and immediately types a query. Index-based libraries must build their index first. fuzzysort's prepared-target cache is cleared each iteration. seaq runs with default options and `cache: false`.

Query: `"nath fe"`, keys: `['givenName', 'familyName']`.

| Library | ops/s | mean (ms) | vs seaq |
|---------|------:|----------:|--------:|
| fuzzysort\* | 1,942 | 0.54 | 6.0x faster |
| uFuzzy | 1,743 | 0.58 | 5.4x faster |
| **seaq** | **323** | **3.10** | **--** |
| seaq (`cache: true`, fresh array) | 319 | 3.21 | about the same |
| MiniSearch | 108 | 9.29 | 3.0x slower |
| Fuse.js | 41 | 24.62 | 7.9x slower |
| Lunr | 17.0 | 57.30 | 19x slower |

\* 0 results at fuzzysort's default threshold. seaq returns 10 for this query.

The `cache: true` row builds seaq's index on a new array every iteration, then searches it. It costs about the same as a scan, so indexing on the first search is free when the list will be searched again.

---

## includeMatches Overhead

10K contacts, `"nath fe"`, fuzziness: 0, no index.

| includeMatches | ops/s | mean (ms) |
|----------------|------:|----------:|
| false | 605 | 1.66 |
| true | 599 | 1.68 |

**No measurable cost in this run** (1%, within run-to-run noise). Match positions are only computed for the final top results. Highlighting work depends on the returned results and their field lengths. Returning more results increases that work.

---

## Limit Optimization: Built-in `limit` vs `.slice()`

10K contacts, query `"na"`, fuzziness: 0, no index.

| Approach | ops/s | mean (ms) |
|----------|------:|----------:|
| `limit: Infinity`, then `.slice(0, 10)` | 327 | 3.06 |
| `limit: 10` | 354 | 2.85 |

**The built-in `limit` is 1.08x faster.** It keeps the top 10 in an O(n log k) heap instead of sorting every match. Both apply the default `threshold`, so they return the same 10 results.

---

## Multi-Word Query Performance

10K contacts, no index. Compares strict vs fuzzy and single-word vs multi-word.

| Query | Fuzziness | ops/s | mean (ms) |
|-------|----------:|------:|----------:|
| `"nath"` (1 word) | 0.2 | 367 | 2.73 |
| `"nath fe"` (2 words) | 0.2 | 314 | 3.19 |
| `"natasha okeefe"` (2 words, long) | 0.2 | 232 | 4.31 |
| `"nath fe"` (2 words) | 0 | 607 | 1.65 |

Key observations:
- **Fuzziness costs ~1.9x**: strict `"nath fe"` runs at 607 ops/s and fuzzy `"nath fe"` at 314 ops/s. A strict search can stop at the first missing character.
- **Multi-word costs ~1.2x** vs single-word at the same fuzziness (367 -> 314 ops/s).
- **Longer queries cost more**: `"natasha okeefe"` runs at 232 ops/s and `"nath fe"` at 314 ops/s, because longer strings need more character comparisons.

---

## Nested Object and Array Performance

seaq natively traverses nested properties (`company.name`) and arrays (`emails.address`). Fuse.js also takes nested keys. In these benchmarks MiniSearch gets pre-flattened data; it can also read nested fields through a custom `extractField`. In the search-only tables, seaq runs with defaults, so the benchmark loop uses its index.

### Nested Property Search: `company.name` (search-only, index pre-built)

| Library | 1K contacts (ops/s) | 5K contacts (ops/s) |
|---------|--------------------:|--------------------:|
| seaq (native nested) | 16,619 | 3,757 |
| MiniSearch (pre-flattened) | 30,518 | 6,203 |
| Fuse.js (native nested) | 354 | 70 |

On already-flattened, indexed data MiniSearch is 1.8x faster than seaq at 1K and 1.7x faster at 5K.

### Array Field Search: `emails.address` (search-only, index pre-built)

| Library | 1K contacts (ops/s) | 5K contacts (ops/s) |
|---------|--------------------:|--------------------:|
| seaq (native array traversal) | 10,186 | 2,227 |
| MiniSearch (pre-flattened) | 3,852 | 712 |
| Fuse.js (native array) | 325 | 62 |

seaq is faster than pre-indexed MiniSearch on array fields: 2.6x at 1K and 3.1x at 5K. Both are 10x+ faster than Fuse.js.

### Deep Nested: `addresses.city` (1K contacts, cold start for Fuse.js)

| Library | ops/s |
|---------|------:|
| seaq (native) | 14,510 |
| MiniSearch (pre-flattened) | 7,969 |
| Fuse.js (native) | 353 |

### Cold Start with Nested Data (includes flattening + index build)

seaq runs with `cache: false`.

| Library | 1K contacts (ops/s) | 5K contacts (ops/s) |
|---------|--------------------:|--------------------:|
| **seaq (no prep needed)** | **2,213** | **451** |
| MiniSearch (flatten + index) | 390 | 72 |
| Fuse.js (index build) | 302 | 55 |

**seaq is 5.7-6.3x faster than MiniSearch and 7.3-8.2x faster than Fuse.js** on cold start with nested data. There is no flattening step and no index build.

### Multi-Field Nested Search (1K contacts)

Searching across `name`, `company.name`, and `addresses.city` with query `"John Acme"`. seaq runs with `cache: false`; Fuse.js builds its index inside each iteration.

| Library | ops/s | mean (ms) |
|---------|------:|----------:|
| seaq | 2,048 | 0.49 |
| Fuse.js | 131 | 7.63 |

seaq is 16x faster than Fuse.js on multi-field nested search.

---

## Running Benchmarks

```bash
cd packages/core

# All benchmarks (takes 2-3 minutes)
bun run benchmark

# Individual benchmark files
bun run benchmark test/perf/seaq.bench.ts
bun run benchmark test/perf/realworld.bench.ts
bun run benchmark test/perf/nested-arrays.bench.ts

# Individual library benchmarks
bun run benchmark test/perf/fuse.bench.ts
bun run benchmark test/perf/minisearch.bench.ts
bun run benchmark test/perf/lunr.bench.ts
bun run benchmark test/perf/ufuzzy.bench.ts
bun run benchmark test/perf/fuzzysort.bench.ts
```

---

## Methodology Notes

1. All benchmarks use Vitest's built-in benchmarking with warmup and multiple iterations for statistical significance.
2. **Cold start** = index build (if any) + search, measured per iteration. seaq passes `cache: false`, since a benchmark loop that repeats the same array would otherwise index it on the second iteration.
3. **Search only** = index pre-built outside the benchmark loop, measures pure search throughput. For seaq, that's the index it builds on a list's second search.
4. **Single search** benchmarks for Fuse.js, MiniSearch, and Lunr include index construction inside each iteration (cold-start behavior). seaq runs with `cache: false` and uFuzzy has no index. fuzzysort caches prepared targets across calls, so its cold benchmarks call `fuzzysort.cleanup()` first.
5. **Result counts differ.** Each library runs with its own defaults, so a faster time can mean less work: fuzzysort's 0.5 default threshold returns nothing for several benchmark queries. For result quality, `bun run report libraries` runs the usefulness searches against every library (see [Result quality](./packages/core/README.md#result-quality)), and `bun run report quality acronyms` prints precision, recall and acronym tables.
6. Numbers will vary by machine. Relative comparisons are more meaningful than absolute ops/s.
