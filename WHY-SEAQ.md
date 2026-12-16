# Why seaq

seaq is a fuzzy search function. One function call, zero dependencies, no index
to manage.

This document is grounded in real benchmark numbers from
[`test/reports/why-seaq.test.ts`](packages/core/test/reports/why-seaq.test.ts),
tested against fuzzysort, Fuse.js, MiniSearch, uFuzzy, and Lunr. All timings are medians
of 80 runs after a 20-run warmup, on Node.js 24.22.1 (Apple Silicon). You can reproduce them yourself:

```
bun run report why-seaq
```

The thesis: **seaq is competitive at any scale with zero setup. Your data can
grow from 20 items to 20K and you change nothing.** One-off searches scan the
list; a list you search again gets an index automatically.

---

## 1. Small lists

Command palettes, file pickers, autocomplete dropdowns. Under 50 items, every
library answers in microseconds.

### Command palette: 20 menu items

| Library    | Time  | vs best |
|------------|------:|--------:|
| seaq       |  5 us |    1.0x |
| fuzzysort  |  5 us |    1.1x |
| uFuzzy     | 10 us |    1.9x |
| Fuse.js    | 16 us |    3.1x |
| MiniSearch | 23 us |    4.6x |

### File picker: "btn" across 21 file paths

| Library    | Time  | vs best | Found `Button.tsx`? |
|------------|------:|--------:|:-------------------:|
| seaq       |  3 us |    1.0x | Yes                 |
| fuzzysort  |  4 us |    1.3x | No                  |
| uFuzzy     |  5 us |    1.6x | No                  |
| Fuse.js    | 15 us |    4.6x | No                  |
| MiniSearch | 23 us |    6.9x | No                  |

On lists this small every library answers in microseconds; seaq is fastest on
both, with fuzzysort close behind on the palette. seaq is the only library
that matched "btn" to `Button.tsx`. fuzzysort finds it
as a subsequence, but the score falls below its default 0.5 threshold.

---

## 2. Acronym matching

Search a list of 12 tech terms (like "Application Programming Interface") using
their acronyms (like "API").

| Query | seaq | fuzzysort | Fuse.js | MiniSearch | uFuzzy |
|-------|:----:|:---------:|:-------:|:----------:|:------:|
| API   |  OK  |    OK     |   OK    |     --     |   --   |
| CLI   |  OK  |    OK     |   --    |     --     |   --   |
| IDE   |  OK  |    OK     |   --    |     --     |   --   |
| TDD   |  OK  |    OK     |   OK    |     --     |   --   |
| SEO   |  OK  |    OK     |   --    |     --     |   --   |
| SPA   |  OK  |    OK     |   --    |     --     |   --   |

**seaq: 6/6. fuzzysort: 6/6. Fuse.js: 2/6. MiniSearch: 0/6. uFuzzy: 0/6.**

seaq gives explicit bonuses when query characters match the first letter of
each word. When the earliest match for a letter is mid-word (the "d" at the end
of "Integrated"), seaq also tries jumping to the next word start ("Development")
and keeps the better score. fuzzysort scores word-start matches the same way.
On the larger 14-query acronym set (`bun run report acronyms`), both find
14/14: seaq ranks all 14 first and fuzzysort ranks 13 first. Fuse.js,
MiniSearch and uFuzzy do not model acronyms.

---

## 3. Cold start on big data

Data just arrived from an API. No time to build an index. You need results now.
seaq runs with `cache: false` here so every run is a true first search.

### 10K contacts, searching "nath"

| Library    |   Time  | vs best |
|------------|--------:|--------:|
| uFuzzy     |  267 us |    1.0x |
| fuzzysort  |  598 us |    2.2x |
| seaq       | 2.34 ms |    8.8x |
| MiniSearch | 9.87 ms |   37.0x |
| Fuse.js    | 14.8 ms |   55.3x |
| Lunr       | 58.0 ms |  217.3x |

### 20K cities, searching "san"

| Library    |    Time  | vs best |
|------------|--------: |--------:|
| uFuzzy     |   999 us |    1.0x |
| seaq       |  4.44 ms |    4.4x |
| fuzzysort  |  5.71 ms |    5.7x |
| Fuse.js    | 18.5 ms  |   18.5x |
| MiniSearch | 29.2 ms  |   29.3x |
| Lunr       |  160 ms  |  160.5x |

uFuzzy is fastest here because it only searches flat string arrays. seaq and
fuzzysort trade places: fuzzysort is 3.9x faster on 10K short names, and seaq is
1.3x faster on 20K cities. seaq is 4-36x faster than Fuse.js, MiniSearch, and
Lunr, which pay to build an index they will never reuse. (fuzzysort's
prepared-target cache is cleared before each run so it starts cold too.)

---

## 4. Scaling without refactoring

The same `seaq()` call, the same options, the same code. Just more data.

```js
seaq(cities, "san", { keys: ["name", "state"] })
```

| Size       |   Time   | Results |
|------------|----------|--------:|
| 20 cities  |     5 us |       1 |
| 200 cities |    44 us |      10 |
| 2K cities  |   435 us |      10 |
| 20K cities |  4.23 ms |      10 |

These are first searches (`cache: false`). Searching the same list again builds
an index automatically, so there is still nothing to build, rebuild, or
invalidate. Your list grew 1000x and you changed zero lines of code. With
indexed libraries, going from 20 to 20K items means adding constructor setup,
`addAll()` calls, rebuild logic, and teardown.

---

## 5. Nested objects

A CRM contact has `company.name` and `emails.address` nested inside it. Search
for "acme" across both fields:

```js
// seaq -- 1 line
seaq(contacts, "acme", { keys: ["company.name", "emails.address"] })

// fuzzysort -- dot paths work, arrays need a getter
fuzzysort.go("acme", contacts, {
  keys: ["company.name", c => c.emails.map(e => e.address).join(" ")],
})

// MiniSearch -- this example flattens the fields
const flat = contacts.map((c, id) => ({
  id,
  companyName: c.company.name,
  emails: c.emails.map(e => e.address).join(" "),
}));
const ms = new MiniSearch({ fields: ["companyName", "emails"] });
ms.addAll(flat);
ms.search("acme");

// uFuzzy -- must build a string haystack
const hay = contacts.map(c =>
  `${c.company.name} ${c.emails.map(e => e.address).join(" ")}`
);
new uFuzzy().search(hay, "acme");
```

MiniSearch can alternatively read nested fields through a custom `extractField`
function.

seaq traverses dot-notation paths and arrays natively. No flattening, no string
concatenation, no data transformation step.

---

## 6. Dynamic data

When data changes between searches -- live feeds, paginated API results, data
that changes every render -- an index built up front has to be rebuilt or
updated. In this benchmark, MiniSearch and Fuse.js build a new index for each
new dataset; seaq just scans it.

### 500 items, dataset alternates each search

| Library    |  Time  | vs best |
|------------|-------:|--------:|
| uFuzzy     |  33 us |    1.0x |
| fuzzysort  |  55 us |    1.7x |
| seaq       | 104 us |    3.2x |
| MiniSearch | 420 us |   12.7x |
| Fuse.js    | 657 us |   19.9x |

The seaq row passes `cache: false`. With the default, seaq indexes an array on
its second search, so a new array each render is simply scanned and nothing is
built that won't be reused.

---

## 7. The tradeoff

When data is large, static, and searched repeatedly, pre-indexed libraries win.
This is where seaq is weakest. Here are the honest numbers.

seaq builds its own index on a list's second search, so the `seaq` rows below
use it. `seaq no index` passes `cache: false` and scans every time.

### Single search on pre-indexed 10K contacts

| Library       |   Time  | vs best |
|---------------|--------:|--------:|
| fuzzysort     |   19 us |    1.0x |
| MiniSearch    |   23 us |    1.2x |
| Lunr          |   61 us |    3.3x |
| uFuzzy        |  318 us |   17.1x |
| seaq          |  385 us |   20.7x |
| seaq no index | 2.22 ms |  119.6x |
| Fuse.js       | 12.1 ms |  648.3x |

fuzzysort's index is an immutable `fuzzysort.snapshot()`.

### Simulated typing: 7 keystrokes on 10K pre-indexed contacts

| Library       | Total   | Per keystroke |
|---------------|--------:|--------------:|
| MiniSearch    |  252 us |        36 us  |
| fuzzysort     |  398 us |        57 us  |
| Lunr          |  704 us |       101 us  |
| uFuzzy        | 2.23 ms |       319 us  |
| seaq          | 5.02 ms |       717 us  |
| seaq no index | 16.4 ms |      2.34 ms  |
| Fuse.js       | 89.1 ms |      12.7 ms  |

seaq's index makes repeated searches 3.3-5.8x faster than scanning, but MiniSearch
is still 17-20x faster than seaq when it can reuse its index, and fuzzysort is
13-20x faster. uFuzzy scans without an index and is still 1.2-2.3x faster than
seaq's index. Those gaps are real. MiniSearch and Lunr look up whole words.
fuzzysort's snapshot only re-checks the previous matches when the query grows by
a keystroke; seaq does that only with `fuzziness: 0`, because a typo-tolerant
search can match items the previous query didn't.

But look at seaq's absolute time: **0.72 ms per keystroke** on this machine
(Node.js on Apple Silicon), well under the 16 ms frame budget for 60fps UI.
Slower devices will take longer, so measure on the ones you target.

The question is not "which is fastest?" It is "do I need to manage an index for
this?"

---

## 8. v1 to v2

seaq v2 has a faster engine, an automatic index, and sensible defaults instead
of a firehose of garbage.

### Engine comparison (fuzziness 0, no index)

| Query      | v1 time  | v1 results | v2 time  | v2 results | Speedup |
|------------|----------|-----------:|----------|-----------:|--------:|
| "san"      | 3.87 ms  |      1,894 | 3.36 ms  |      2,251 |    1.2x |
| "new york" | 3.63 ms  |          3 | 2.39 ms  |          4 |    1.5x |
| "los ang"  | 3.59 ms  |          5 | 2.49 ms  |         47 |    1.4x |

The core scoring engine is 1.2-1.5x faster through pre-lowered targets, bitmask
pre-filtering, and a quadratic miss penalty, while matching more: shorthand,
swapped letters, accents, and words in any order, which is why "los ang" finds
47 cities instead of 5. A short query like "san" gains the least, because v2 finds and
scores more matches for it.

### The real v2 win: limit + threshold

| Query  | v1 time  | v1 results | v2 time  | v2 results |
|--------|----------|-----------:|----------|-----------:|
| "san"  | 3.81 ms  |      1,894 | 3.02 ms  |         10 |
| "na"   | 4.33 ms  |      4,808 | 3.72 ms  |         10 |

v1 scored and sorted every item, then you called `.slice(0, 10)` to get the top
results. A query like "nath" on 10K contacts returned 9,756 results -- 97.5%
garbage.

v2 defaults to `{ limit: 10, threshold: 0.3 }`. The threshold drops results
scoring below 30% of the best match. The heap keeps only the top N without a
full sort. You get 10 good results instead of 9,756 bad ones, and it is 1.2-1.3x
faster too.

---

## 9. Result quality

Speed only matters if the right result comes first. The playground's "How they
compare" section and [Result quality](packages/core/README.md#result-quality)
in the README run the same searches through every library: 72 written by hand,
and 1,596 made from random contacts, cities and language names the way people
type them, on a seed seaq's ranking wasn't tuned on.

seaq puts the intended record first in 97% of the generated searches;
MiniSearch 89%, uFuzzy 77%, Fuse.js 72%, fuzzysort 58%. Where others do better:
a letter typed twice ("saanchez"), which MiniSearch, uFuzzy and Fuse.js find
far more often, and raw speed, where fuzzysort and MiniSearch answer many times
faster once indexed. The searches were chosen while working on seaq, so take
them as one view, and try your own data in the playground.

---

## When to use seaq

**Use seaq when:**

- You do not want to manage an index (seaq keeps its own)
- Data is dynamic -- changes each render, arrives from an API
- List size is unpredictable (20 today, 20K tomorrow)
- You need nested object or array traversal
- Users type shorthand, acronyms (NYC -> New York City), swapped letters or typos
- You want 1 function call, 0 setup, 0 dependencies

**Consider fuzzysort when:**

- You search short strings (file names, commands, names) and never need typo
  tolerance -- it only matches characters in order, so "jonh" won't find "John"
- Data is static enough to `snapshot()` once and you want the fastest typing

**Consider MiniSearch, uFuzzy or Fuse.js when:**

- Your users often type a letter twice ("saanchez"); they find those names more
  often than seaq does

**Consider MiniSearch or Lunr when:**

- Data is large AND static AND searched repeatedly, and microseconds per
  keystroke matter
- You need full-text features (stemming, stop words, field boosting)

**The mental model:** seaq is `Array.filter()` with smart fuzzy scoring.
One-off searches just scan; a list you search again gets an index
automatically. Fast enough for any UI.
