/**
 * Searches people make and the results they'd want (test/usefulness/), so
 * ranking can't quietly get worse. `bun run report usefulness` compares them
 * with seaq 1.x.
 */
import { describe, expect, test } from "vite-plus/test";
import { seaq } from "../src/index";
import { cases } from "./usefulness/cases";
import { judge, results, type Search } from "./usefulness/run";
import { generated, HELD_OUT_SEED, TUNING_SEED } from "./usefulness/generated";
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
	"last names, a letter typed twice": [0.58, 0.22],
	"contact full names": [0.99, 1],
	"the 500 largest cities": [0.95, 1],
	"their names without accents": [1, 1],
	"locale tags": [1, 1],
	"locale regions": [1, 1],
	"locale languages": [1, 1],
};

// Hundreds of searches over 20,000 cities: about 5 s on CI with coverage
describe("sweeps", { timeout: 30_000 }, () => {
	for (const sweep of sweeps()) {
		test(`${sweep.name} (${sweep.probes.length} searches)`, () => {
			const [first, top3] = floors[sweep.name] ?? [1, 1];
			const rate = hitRate(search, sweep);
			expect(rate.first).toBeGreaterThanOrEqual(first);
			expect(rate.top3).toBeGreaterThanOrEqual(top3);
		});
	}
});

// The same for searches made up from random records, on either seed
const generatedFloors: Record<string, [number, number]> = {
	"contacts: both names' first 3 letters": [0.94, 0.98],
	"contacts: first name only": [1.0, 0.99],
	"contacts: last name, first name": [0.99, 1.0],
	"contacts: a letter doubled": [0.89, 0.99],
	"cities: city state": [0.99, 1.0],
	"cities: a letter dropped": [0.89, 0.93],
	"cities: a letter doubled": [0.78, 0.8],
	"cities: two letters swapped": [0.99, 0.98],
	"locales: region language": [0.98, 0.99],
	"locales: two letters swapped in the region": [0.94, 0.98],
};

// Hundreds of searches over 20,000 cities: about 5 s on CI with coverage
describe("generated searches", { timeout: 30_000 }, () => {
	for (const seed of [TUNING_SEED, HELD_OUT_SEED]) {
		for (const sweep of generated(seed)) {
			test(`seed ${seed}, ${sweep.name}`, () => {
				const [first, top3] = generatedFloors[sweep.name] ?? [1, 1];
				const rate = hitRate(search, sweep);
				expect(rate.first).toBeGreaterThanOrEqual(first);
				expect(rate.top3).toBeGreaterThanOrEqual(top3);
			});
		}
	}
});
