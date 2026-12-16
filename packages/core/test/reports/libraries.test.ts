/**
 * The usefulness searches (test/usefulness/) against every library in the
 * playground, with its default settings: the hand-written cases, the sweeps
 * and the generated searches of the held-out seed, and how long a search
 * takes on each dataset once indexes are built. Run with
 * `bun run report libraries`; it also writes the numbers the playground
 * shows (apps/website/src/comparison.json).
 */
import { writeFileSync } from "node:fs";
import { expect, test } from "vite-plus/test";
import { cases } from "../usefulness/cases";
import { generated, HELD_OUT_SEED } from "../usefulness/generated";
import { libraries, type Library } from "../usefulness/libraries";
import { judge, results } from "../usefulness/run";
import { type SetName, sets } from "../usefulness/sets";
import { type Sweep, sweeps } from "../usefulness/sweep";

const OUT = new URL(
	"../../../../apps/website/src/comparison.json",
	import.meta.url,
);

interface Rate {
	first: number;
	top3: number;
}

/** Hit rates like `hitRate`, and each search's time in ms. */
function measure(lib: Library, sweep: Sweep, times: number[]): Rate {
	const set = sets[sweep.set];
	let first = 0;
	let top3 = 0;
	for (const probe of sweep.probes) {
		const start = performance.now();
		const found = lib.search(set.data, probe.query, set.keys, set.fuzziness);
		times.push(performance.now() - start);
		if (found[0] !== undefined && probe.wanted(found[0])) first++;
		const inTop3 = found.slice(0, 3).filter(probe.wanted).length;
		if (inTop3 >= Math.min(3, probe.count)) top3++;
	}
	const n = sweep.probes.length;
	return { first: first / n, top3: top3 / n };
}

const median = (xs: number[]) => {
	const s = [...xs].sort((a, b) => a - b);
	return s[Math.floor(s.length / 2)] ?? 0;
};
const pct = (n: number) => `${Math.round(n * 100)}%`;
const time = (ms: number) =>
	ms < 1 ? `${Math.round(ms * 1000)} µs` : `${ms.toFixed(1)} ms`;

test("libraries: usefulness, sweeps, generated searches and speed", () => {
	const setNames = Object.keys(sets) as SetName[];
	const kinds = generated(HELD_OUT_SEED);
	const all = sweeps();

	// Build indexes and snapshots, and warm up, before timing anything
	for (const lib of libraries) {
		for (const name of setNames) {
			const set = sets[name];
			for (let i = 0; i < 20; i++) {
				lib.search(set.data, "an", set.keys, set.fuzziness);
			}
		}
	}

	const rows = libraries.map((lib) => {
		const right = cases.filter((c) => !judge(results(lib.search, c), c.check));
		const times = Object.fromEntries(
			setNames.map((n) => [n, [] as number[]]),
		) as Record<SetName, number[]>;
		const sweepRates = all.map((s) => measure(lib, s, times[s.set]));
		const kindRates = kinds.map((s) => measure(lib, s, times[s.set]));
		const mean = (rates: Rate[]) => ({
			first: rates.reduce((a, r) => a + r.first, 0) / rates.length,
			top3: rates.reduce((a, r) => a + r.top3, 0) / rates.length,
		});
		return {
			name: lib.name,
			settings: lib.settings,
			cases: right.length,
			sweeps: sweepRates,
			kinds: kindRates,
			generated: mean(kindRates),
			medianMs: Object.fromEntries(
				setNames.map((n) => [n, median(times[n])]),
			) as Record<SetName, number>,
		};
	});

	const head = (first: string) =>
		[
			`| ${first} | ${rows.map((r) => r.name).join(" | ")} |`,
			`|---|${rows.map(() => "---").join("|")}|`,
		].join("\n");
	const line = (label: string, cells: string[]) =>
		`| ${label} | ${cells.join(" | ")} |`;

	const out: string[] = [];
	out.push(
		head("Summary"),
		line(
			`hand-written searches right (of ${cases.length})`,
			rows.map((r) => String(r.cases)),
		),
		line(
			`generated searches, first (seed ${HELD_OUT_SEED})`,
			rows.map((r) => pct(r.generated.first)),
		),
		line(
			"generated searches, top 3",
			rows.map((r) => pct(r.generated.top3)),
		),
		"",
		head(`Seed ${HELD_OUT_SEED}, first / top 3`),
		...kinds.map((k, i) =>
			line(
				`${k.name} (${k.probes.length})`,
				rows.map((r) => `${pct(r.kinds[i]!.first)} / ${pct(r.kinds[i]!.top3)}`),
			),
		),
		"",
		head("Sweeps, first / top 3"),
		...all.map((s, i) =>
			line(
				`${s.name} (${s.probes.length})`,
				rows.map(
					(r) => `${pct(r.sweeps[i]!.first)} / ${pct(r.sweeps[i]!.top3)}`,
				),
			),
		),
		"",
		head("Median search, index built"),
		...setNames
			.filter((n) => rows[0]!.medianMs[n] > 0)
			.map((n) =>
				line(
					`${n} (${sets[n].data.length})`,
					rows.map((r) => time(r.medianMs[n])),
				),
			),
	);
	console.log(out.join("\n"));

	writeFileSync(
		OUT,
		`${JSON.stringify(
			{
				seed: HELD_OUT_SEED,
				cases: cases.length,
				kinds: kinds.map((k) => ({ name: k.name, searches: k.probes.length })),
				sets: Object.fromEntries(setNames.map((n) => [n, sets[n].data.length])),
				libraries: rows.map((r) => ({
					name: r.name,
					settings: r.settings,
					cases: r.cases,
					generated: r.generated,
					kinds: r.kinds,
					medianMs: r.medianMs,
				})),
			},
			(_, v) => (typeof v === "number" ? Math.round(v * 10000) / 10000 : v),
			"\t",
		)}\n`,
	);
	expect(rows).toHaveLength(libraries.length);
}, 600_000);
