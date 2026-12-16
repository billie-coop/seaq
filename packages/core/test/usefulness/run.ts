import type { Case, Check } from "./cases";
import { sets } from "./sets";

/** A search like seaq's: items, best first. */
export type Search = (
	data: unknown[],
	query: string,
	keys: string[] | undefined,
	fuzziness: number,
) => unknown[];

const matches = (label: string, pattern: string) =>
	pattern.endsWith("*")
		? label.startsWith(pattern.slice(0, -1))
		: pattern.startsWith("* ")
			? label.endsWith(pattern.slice(1))
			: label === pattern;

/** Why `labels` (results, best first) fail `check`, or `null`. */
export function judge(labels: string[], check: Check): string | null {
	if ("first" in check) {
		const first = labels[0];
		return first !== undefined && check.first.some((p) => matches(first, p))
			? null
			: `first is ${first ?? "nothing"}`;
	}
	if ("top" in check) {
		const top = labels.slice(0, check.top.length);
		const unused = [...top];
		for (const pattern of check.top) {
			const at = unused.findIndex((l) => matches(l, pattern));
			if (at < 0) return `top ${check.top.length} are ${top.join("; ")}`;
			unused.splice(at, 1);
		}
		return null;
	}
	const above = labels.findIndex((l) => matches(l, check.above));
	const below = labels.findIndex((l) => matches(l, check.below));
	if (above < 0) return `${check.above} not found`;
	return below >= 0 && below < above
		? `${check.below} is #${below + 1}, ${check.above} #${above + 1}`
		: null;
}

/** The labels of a case's results. */
export function results(search: Search, c: Case): string[] {
	const set = sets[c.set];
	const found = search(
		set.data,
		c.query,
		set.keys,
		c.fuzziness ?? set.fuzziness,
	);
	return found.map(set.label);
}
