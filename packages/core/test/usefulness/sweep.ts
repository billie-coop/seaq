/**
 * Searches generated from the data itself, many at a time: every contact's
 * first name, its first three letters (wanting anyone with a name that
 * starts with them), last name with its second letter typed twice, and full
 * name; the 500 largest cities by name, and those
 * names typed without accents; every locale's tag, region and language. Each
 * knows which items it wants, and a sweep counts how often one of them comes
 * first, and how often they fill the top 3 (or all of them are in it, when
 * there are fewer).
 */
import type { City, Contact, Locale } from "@seaq/test-data";
import type { Search } from "./run";
import { type SetName, sets } from "./sets";

export interface Probe {
	query: string;
	wanted: (item: unknown) => boolean;
	/** How many items are wanted. */
	count: number;
}

export interface Sweep {
	name: string;
	set: SetName;
	probes: Probe[];
}

export interface HitRate {
	first: number;
	top3: number;
}

/**
 * "Montréal" as typed on a keyboard without accents: "montreal". Only Latin
 * letters lose theirs: "й" isn't "и" with an accent to a Russian speaker.
 */
export const plain = (s: string) =>
	s
		.normalize("NFD")
		.replace(/([a-z])[\u0300-\u036f]+/gi, "$1")
		.normalize("NFC")
		.toLowerCase();

/** One probe per distinct key, wanting the items with that key. */
function probesBy<T>(
	items: T[],
	key: (item: T) => string | undefined,
): Probe[] {
	const groups = new Map<string, T[]>();
	for (const item of items) {
		const k = key(item);
		if (k === undefined) continue;
		const group = groups.get(k);
		if (group) group.push(item);
		else groups.set(k, [item]);
	}
	return [...groups].map(([k, group]) => {
		const wanted = new Set<unknown>(group);
		return {
			query: k.toLowerCase(),
			wanted: (item) => wanted.has(item),
			count: group.length,
		};
	});
}

/**
 * The first three letters of each first name, wanting anyone with a name
 * (first, middle or last) that starts with them.
 */
function typed(contacts: Contact[]): Probe[] {
	const prefixes = new Set(
		contacts
			.filter((c) => c.givenName.length > 3)
			.map((c) => c.givenName.slice(0, 3).toLowerCase()),
	);
	return [...prefixes].map((prefix) => {
		const wanted = new Set<unknown>(
			contacts.filter((c) =>
				[c.givenName, c.middleName, c.familyName].some((n) =>
					n.toLowerCase().startsWith(prefix),
				),
			),
		);
		return {
			query: prefix,
			wanted: (item) => wanted.has(item),
			count: wanted.size,
		};
	});
}

/** One probe per distinct name, wanting the first (largest) city with it. */
function largest(cities: City[], query: (c: City) => string): Probe[] {
	const seen = new Set<string>();
	const probes: Probe[] = [];
	for (const city of cities) {
		const q = query(city);
		if (seen.has(q)) continue;
		seen.add(q);
		probes.push({ query: q, wanted: (item) => item === city, count: 1 });
	}
	return probes;
}

/** "English (Canada)": ["English", "Canada"]. */
const parts = (english: string) =>
	/^(.*) \((.*)\)$/.exec(english)?.slice(1) ?? [english, undefined];

export function sweeps(): Sweep[] {
	const contacts = sets.contacts.data as Contact[];
	const cities = (sets.cities.data as City[]).slice(0, 500);
	const locales = sets.locales.data as Locale[];
	return [
		{
			name: "contact first names",
			set: "contacts",
			probes: probesBy(contacts, (c) => c.givenName),
		},
		{
			name: "first names, 3 letters typed",
			set: "contacts",
			probes: typed(contacts),
		},
		{
			name: "last names, a letter typed twice",
			set: "contacts",
			probes: probesBy(contacts, (c) =>
				c.familyName.length > 3
					? c.familyName.slice(0, 2) + c.familyName.slice(1)
					: undefined,
			),
		},
		{
			name: "contact full names",
			set: "contacts",
			probes: probesBy(contacts, (c) => `${c.givenName} ${c.familyName}`),
		},
		{
			// The list is sorted by population, so each is the largest of its name
			name: "the 500 largest cities",
			set: "cities",
			probes: largest(cities, (c) => c.name.toLowerCase()),
		},
		{
			name: "their names without accents",
			set: "cities",
			probes: largest(
				cities.filter((c) => plain(c.name) !== c.name.toLowerCase()),
				(c) => plain(c.name),
			),
		},
		{
			name: "locale tags",
			set: "locales",
			probes: probesBy(locales, (l) => l.tag),
		},
		{
			name: "locale regions",
			set: "locales",
			probes: probesBy(locales, (l) => parts(l.english)[1]),
		},
		{
			name: "locale languages",
			set: "locales",
			probes: probesBy(locales, (l) => parts(l.english)[0]),
		},
	];
}

/** How often `search` finds what each probe of `sweep` wants. */
export function hitRate(search: Search, sweep: Sweep): HitRate {
	const set = sets[sweep.set];
	let first = 0;
	let top3 = 0;
	for (const probe of sweep.probes) {
		const found = search(set.data, probe.query, set.keys, set.fuzziness);
		if (found[0] !== undefined && probe.wanted(found[0])) first++;
		const inTop3 = found.slice(0, 3).filter(probe.wanted).length;
		if (inTop3 >= Math.min(3, probe.count)) top3++;
	}
	const n = sweep.probes.length;
	return { first: first / n, top3: top3 / n };
}
