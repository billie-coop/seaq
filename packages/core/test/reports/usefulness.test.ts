/**
 * The usefulness cases (test/usefulness/cases.ts) against seaq 1.x and this
 * seaq, side by side: which each gets right, and their top results. Run with
 * `bun run report usefulness`.
 */
// @ts-expect-error - seaq 1.x ships no types
import { seaq as seaqV1 } from "seaq-v1/dist/seaq.esm.js";
import { expect, test } from "vite-plus/test";
import { seaq } from "../../src/index";
import { cases } from "../usefulness/cases";
import { judge, results, type Search } from "../usefulness/run";
import { generated, HELD_OUT_SEED, TUNING_SEED } from "../usefulness/generated";
import { hitRate, sweeps } from "../usefulness/sweep";

const v1: Search = (data, query, keys, fuzziness) =>
	(seaqV1(data, query, keys, fuzziness || undefined) as unknown[]).slice(0, 10);
const v2: Search = (data, query, keys, fuzziness) =>
	seaq(data, query, { keys, fuzziness });

const mark = (failure: string | null) => (failure ? "✗" : "✓");
const top3 = (labels: string[]) => labels.slice(0, 3).join("; ");

test("usefulness, seaq 1.x and 2", () => {
	const rows = cases.map((c) => {
		const old = results(v1, c);
		const now = results(v2, c);
		return { c, old, now, v1: judge(old, c.check), v2: judge(now, c.check) };
	});
	const lines = ["| set | query | 1.x | 2 | 1.x top 3 | 2 top 3 |"];
	lines.push("|---|---|---|---|---|---|");
	for (const r of rows) {
		lines.push(
			`| ${r.c.set} | ${r.c.query} | ${mark(r.v1)} | ${mark(r.v2)} | ${top3(r.old)} | ${top3(r.now)} |`,
		);
	}
	const count = (f: (r: (typeof rows)[number]) => boolean) =>
		rows.filter(f).length;
	lines.push(
		"",
		`${rows.length} cases: 1.x gets ${count((r) => !r.v1)} right, 2 gets ${count((r) => !r.v2)}; ` +
			`worse than 1.x: ${count((r) => !r.v1 && !!r.v2)}, better: ${count((r) => !!r.v1 && !r.v2)}.`,
	);
	console.log(lines.join("\n"));
	expect(rows.length).toBe(cases.length);
});

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;

test("sweeps, seaq 1.x and 2", () => {
	const lines = [
		"| sweep | searches | 1.x first | 2 first | 1.x top 3 | 2 top 3 |",
		"|---|---|---|---|---|---|",
	];
	for (const sweep of sweeps()) {
		const old = hitRate(v1, sweep);
		const now = hitRate(v2, sweep);
		lines.push(
			`| ${sweep.name} | ${sweep.probes.length} | ${pct(old.first)} | ${pct(now.first)} | ${pct(old.top3)} | ${pct(now.top3)} |`,
		);
	}
	console.log(lines.join("\n"));
	expect(lines.length).toBeGreaterThan(2);
});

for (const [label, seed] of [
	["tuning", TUNING_SEED],
	["held out", HELD_OUT_SEED],
] as const) {
	test(`generated searches, seed ${seed} (${label}), seaq 1.x and 2`, () => {
		const lines = [
			`| seed ${seed} (${label}) | searches | 1.x first | 2 first | 1.x top 3 | 2 top 3 |`,
			"|---|---|---|---|---|---|",
		];
		for (const sweep of generated(seed)) {
			const old = hitRate(v1, sweep);
			const now = hitRate(v2, sweep);
			lines.push(
				`| ${sweep.name} | ${sweep.probes.length} | ${pct(old.first)} | ${pct(now.first)} | ${pct(old.top3)} | ${pct(now.top3)} |`,
			);
		}
		console.log(lines.join("\n"));
		expect(lines.length).toBeGreaterThan(2);
	});
}
