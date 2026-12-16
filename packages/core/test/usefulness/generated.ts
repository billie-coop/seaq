/**
 * Searches made up from random records, the way a person types them: a
 * word's first letters, the first name only, accents dropped, one typo (a
 * letter dropped, doubled or swapped), words reordered, "city state". The
 * records come from a seeded generator: tune against one seed, and check a
 * second, held-out one to see the tuning wasn't fitted to the first.
 *
 * Each search wants every item equivalent to its record (namesakes count),
 * and is scored like the other sweeps.
 */
import type { City, Contact, Locale } from "@seaq/test-data";
import { type Probe, plain, type Sweep } from "./sweep";
import { sets } from "./sets";

/** The seed for tuning, and the one held out from it. */
export const TUNING_SEED = 1;
export const HELD_OUT_SEED = 2;

/** Searches of each kind. */
const PER_KIND = 100;

/** A small seeded generator (mulberry32), giving numbers in [0, 1). */
export function random(seed: number): () => number {
	let a = seed >>> 0;
	return () => {
		a = (a + 0x6d2b79f5) >>> 0;
		let t = a;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

type Typo = "dropped" | "doubled" | "swapped";

/**
 * `word` with one typo, never in its first letter (people rarely miss
 * that), or undefined when it's too short to make one.
 */
function typo(word: string, kind: Typo, rnd: () => number): string | undefined {
	if (word.length < 4) return undefined;
	if (kind === "swapped") {
		// Two different letters, so the swap changes something
		const at = [...Array(word.length - 2).keys()]
			.map((i) => i + 1)
			.filter((i) => word[i] !== word[i + 1]);
		if (at.length === 0) return undefined;
		const i = at[Math.floor(rnd() * at.length)]!;
		return word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2);
	}
	const i = 1 + Math.floor(rnd() * (word.length - 1));
	return kind === "dropped"
		? word.slice(0, i) + word.slice(i + 1)
		: word.slice(0, i + 1) + word.slice(i);
}

/**
 * Up to PER_KIND probes: `make` turns a random record into a search and the
 * test for what it wants, or skips it with undefined.
 */
function sample<T>(
	items: T[],
	rnd: () => number,
	make: (item: T) => readonly [string, (other: T) => boolean] | undefined,
): Probe[] {
	const probes: Probe[] = [];
	const seen = new Set<string>();
	for (
		let tries = 0;
		probes.length < PER_KIND && tries < PER_KIND * 50;
		tries++
	) {
		const made = make(items[Math.floor(rnd() * items.length)]!);
		if (!made || seen.has(made[0])) continue;
		const [query, same] = made;
		seen.add(query);
		const wanted = new Set<unknown>(items.filter(same));
		probes.push({
			query,
			wanted: (item) => wanted.has(item),
			count: wanted.size,
		});
	}
	return probes;
}

const lower = (s: string) => s.toLowerCase();
/** The longest word of a name: the one a typo is most likely in. */
const longest = (s: string) =>
	s.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a));

export function generated(seed: number): Sweep[] {
	const rnd = random(seed);
	const contacts = sets.contacts.data as Contact[];
	const cities = sets.cities.data as City[];
	const locales = sets.locales.data as Locale[];

	const fullName = (c: Contact) => lower(`${c.givenName} ${c.familyName}`);
	const sameName = (c: Contact) => (o: Contact) => fullName(o) === fullName(c);
	const cityName = (c: City) => plain(c.name);
	const sameCity = (c: City) => (o: City) => cityName(o) === cityName(c);
	const sameTag = (l: Locale) => (o: Locale) => o.tag === l.tag;
	const region = (l: Locale) => /\((.*)\)$/.exec(l.english)?.[1];
	const language = (l: Locale) => l.english.replace(/ \(.*\)$/, "");

	const contactTypo = (kind: Typo) => (c: Contact) => {
		const family = typo(lower(c.familyName), kind, rnd);
		return family === undefined
			? undefined
			: ([`${lower(c.givenName)} ${family}`, sameName(c)] as const);
	};
	const cityTypo = (kind: Typo) => (c: City) => {
		const name = lower(c.name);
		const word = longest(name);
		const changed = typo(word, kind, rnd);
		return changed === undefined
			? undefined
			: ([name.replace(word, changed), sameCity(c)] as const);
	};

	const sweeps: [string, Sweep["set"], Probe[]][] = [
		[
			"contacts: both names' first 3 letters",
			"contacts",
			sample(contacts, rnd, (c) => {
				const g = lower(c.givenName).slice(0, 3);
				const f = lower(c.familyName).slice(0, 3);
				return [
					`${g} ${f}`,
					(o) =>
						lower(o.givenName).startsWith(g) &&
						lower(o.familyName).startsWith(f),
				];
			}),
		],
		[
			"contacts: first name only",
			"contacts",
			sample(contacts, rnd, (c) => [
				lower(c.givenName),
				(o) => o.givenName === c.givenName,
			]),
		],
		[
			"contacts: last name, first name",
			"contacts",
			sample(contacts, rnd, (c) => [
				lower(`${c.familyName} ${c.givenName}`),
				sameName(c),
			]),
		],
		[
			"contacts: a letter dropped",
			"contacts",
			sample(contacts, rnd, contactTypo("dropped")),
		],
		[
			"contacts: a letter doubled",
			"contacts",
			sample(contacts, rnd, contactTypo("doubled")),
		],
		[
			"contacts: two letters swapped",
			"contacts",
			sample(contacts, rnd, contactTypo("swapped")),
		],
		[
			"cities: name",
			"cities",
			sample(cities, rnd, (c) => [lower(c.name), sameCity(c)]),
		],
		[
			"cities: name, accents dropped",
			"cities",
			sample(cities, rnd, (c) =>
				cityName(c) === lower(c.name) ? undefined : [cityName(c), sameCity(c)],
			),
		],
		[
			"cities: city state",
			"cities",
			sample(cities, rnd, (c) =>
				c.state === undefined || c.state === ""
					? undefined
					: [
							lower(`${c.name} ${c.state}`),
							(o) => sameCity(c)(o) && o.state === c.state,
						],
			),
		],
		[
			"cities: a letter dropped",
			"cities",
			sample(cities, rnd, cityTypo("dropped")),
		],
		[
			"cities: a letter doubled",
			"cities",
			sample(cities, rnd, cityTypo("doubled")),
		],
		[
			"cities: two letters swapped",
			"cities",
			sample(cities, rnd, cityTypo("swapped")),
		],
		[
			"locales: language region",
			"locales",
			sample(locales, rnd, (l) => {
				const r = region(l);
				return r === undefined
					? undefined
					: [lower(`${language(l)} ${r}`), sameTag(l)];
			}),
		],
		[
			"locales: region language",
			"locales",
			sample(locales, rnd, (l) => {
				const r = region(l);
				return r === undefined
					? undefined
					: [lower(`${r} ${language(l)}`), sameTag(l)];
			}),
		],
		[
			"locales: native name, accents dropped",
			"locales",
			sample(locales, rnd, (l) =>
				plain(l.native) === lower(l.native)
					? undefined
					: [plain(l.native), sameTag(l)],
			),
		],
		[
			// The picker allows no typos, but a swap isn't one
			"locales: two letters swapped in the region",
			"locales",
			sample(locales, rnd, (l) => {
				const r = region(l);
				const changed =
					r === undefined ? undefined : typo(lower(r), "swapped", rnd);
				return changed === undefined
					? undefined
					: [`${lower(language(l))} ${changed}`, sameTag(l)];
			}),
		],
	];
	return sweeps.map(([name, set, probes]) => ({ name, set, probes }));
}
