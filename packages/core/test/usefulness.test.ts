/**
 * Searches people make and the results they'd want (test/usefulness/), so
 * ranking can't quietly get worse. `bun run report usefulness` compares them
 * with seaq 1.x.
 */
import { describe, expect, test } from "vite-plus/test";
import { seaq } from "../src/index";
import { cases } from "./usefulness/cases";
import { judge, results, type Search } from "./usefulness/run";
import { hitRate, sweeps } from "./usefulness/sweep";

const search: Search = (data, query, keys, fuzziness) =>
	seaq(data, query, { keys, fuzziness });

describe("usefulness", () => {
	for (const c of cases) {
		const name = `${c.set}: ${c.query}`;
		const run = () => expect(judge(results(search, c), c.check)).toBeNull();
		if (c.known) test.fails(`${name} (known: ${c.known})`, run);
		else test(name, run);
	}
});

// The share each sweep gets right today, first and in the top 3, rounded
// down: raise them when ranking improves
const floors: Record<string, [number, number]> = {
	"contact first names": [0.99, 0.98],
	"first names, 3 letters typed": [1, 0.97],
	"last names, a letter typed twice": [0.59, 0.25],
	"contact full names": [0.99, 1],
	"the 500 largest cities": [0.95, 1],
	"their names without accents": [1, 1],
	"locale tags": [1, 1],
	"locale regions": [1, 1],
	"locale languages": [1, 1],
};

describe("sweeps", () => {
	for (const sweep of sweeps()) {
		test(`${sweep.name} (${sweep.probes.length} searches)`, () => {
			const [first, top3] = floors[sweep.name] ?? [1, 1];
			const rate = hitRate(search, sweep);
			expect(rate.first).toBeGreaterThanOrEqual(first);
			expect(rate.top3).toBeGreaterThanOrEqual(top3);
		});
	}
});
