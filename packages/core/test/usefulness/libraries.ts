/**
 * The libraries in seaq's playground, called the way the playground calls
 * them (apps/website/src/engines.ts) with its default settings, so the
 * usefulness searches can be run against each. Indexes and snapshots are
 * built once per list and reused, as the playground's "pre-indexed" default
 * does; `prepare` builds them so timings cover searching only.
 */
import uFuzzy from "@leeoniya/ufuzzy";
// @ts-expect-error - seaq 1.x ships no types
import { seaq as seaqV1 } from "seaq-v1/dist/seaq.esm.js";
import Fuse from "fuse.js";
import fuzzysort from "fuzzysort";
import lunr from "lunr";
import MiniSearch from "minisearch";
import { seaq } from "../../src/index";
import type { Search } from "./run";

export interface Library {
	name: string;
	/** Settings as the playground's defaults, for the docs. */
	settings: string;
	search: Search;
}

/** A field's text, arrays joined, as the playground resolves keys. */
function field(item: unknown, key: string): string {
	let val: unknown = item;
	for (const part of key.split(".")) {
		if (val == null) break;
		if (Array.isArray(val)) {
			return val
				.map((v) => String((v as Record<string, unknown>)?.[part] ?? ""))
				.join(" ");
		}
		val = (val as Record<string, unknown>)[part];
	}
	return String(val ?? "");
}

/** One cached value per list and key set. */
function cached<T>(build: (data: unknown[], keys: string[] | undefined) => T) {
	const cache = new WeakMap<unknown[], Map<string, T>>();
	return (data: unknown[], keys: string[] | undefined): T => {
		let byKeys = cache.get(data);
		if (!byKeys) cache.set(data, (byKeys = new Map()));
		const k = keys?.join("\0") ?? "";
		let value = byKeys.get(k);
		if (value === undefined) byKeys.set(k, (value = build(data, keys)));
		return value;
	};
}

/** Documents with one text field per key (dots flattened), or `text`. */
const fieldsOf = (keys: string[] | undefined) =>
	keys ? keys.map((k) => k.replace(/\./g, "_")) : ["text"];
const docsOf = (data: unknown[], keys: string[] | undefined) =>
	data.map((item, id) => {
		const doc: Record<string, string | number> = { id };
		if (!keys) doc.text = String(item);
		else for (const k of keys) doc[k.replace(/\./g, "_")] = field(item, k);
		return doc;
	});

const fuse = cached(
	(data, keys) =>
		new Fuse(data, {
			...(keys ? { keys } : {}),
			threshold: 0.6,
			distance: 100,
			ignoreLocation: false,
			minMatchCharLength: 1,
			isCaseSensitive: false,
		}),
);

const fuzzysortKeyed = cached((data, keys) =>
	fuzzysort.snapshot(data, {
		keys: (keys ?? []).map((k) => (item: unknown) => field(item, k)),
	}),
);
const fuzzysortStrings = cached((data) => fuzzysort.snapshot(data as string[]));

const miniSearch = cached((data, keys) => {
	const fields = fieldsOf(keys);
	const index = new MiniSearch({ fields });
	index.addAll(docsOf(data, keys));
	return index;
});

const lunrIndex = cached((data, keys) => {
	const fields = fieldsOf(keys);
	const docs = docsOf(data, keys);
	return lunr(function () {
		this.ref("id");
		for (const f of fields) this.field(f);
		for (const doc of docs) this.add(doc);
	});
});

const haystack = cached((data, keys) =>
	keys
		? data.map((item) => keys.map((k) => field(item, k)).join(" "))
		: (data as string[]),
);
const uf = new uFuzzy({ intraMode: 1, intraSub: 1, intraTrn: 1, intraDel: 1 });

const TOP = 10;

export const libraries: Library[] = [
	{
		name: "seaq 2",
		settings: "fuzziness 0.2 (0 for locales), limit 10, threshold 0.3",
		search: (data, query, keys, fuzziness) =>
			seaq(data, query, { keys, fuzziness }),
	},
	{
		name: "seaq 1.x",
		settings: "fuzziness 0.2 (0 for locales)",
		search: (data, query, keys, fuzziness) =>
			(seaqV1(data, query, keys, fuzziness || undefined) as unknown[]).slice(
				0,
				TOP,
			),
	},
	{
		name: "fuzzysort",
		settings: "threshold 0.5, limit 10",
		search: (data, query, keys) => {
			const options = { threshold: 0.5, limit: TOP };
			return keys
				? fuzzysort
						.go(query, fuzzysortKeyed(data, keys), options)
						.map((r) => r.obj)
				: fuzzysort
						.go(query, fuzzysortStrings(data, keys), options)
						.map((r) => r.target);
		},
	},
	{
		name: "Fuse.js",
		settings: "its defaults: threshold 0.6, distance 100",
		search: (data, query, keys) =>
			fuse(data, keys)
				.search(query, { limit: TOP })
				.map((r) => r.item),
	},
	{
		name: "MiniSearch",
		settings: "prefix, fuzzy 0.2, its default weights",
		search: (data, query, keys) =>
			miniSearch(data, keys)
				.search(query, {
					prefix: true,
					fuzzy: 0.2,
					combineWith: "OR",
				})
				.slice(0, TOP)
				.map((r) => data[r.id as number]),
	},
	{
		name: "uFuzzy",
		settings: "intraMode 1, one substitution, transposition or deletion",
		search: (data, query, keys) => {
			const [idxs, info, order] = uf.search(haystack(data, keys), query);
			if (!idxs) return [];
			const ranked = info && order ? order.map((o) => info.idx[o]!) : [...idxs];
			return ranked.slice(0, TOP).map((i) => data[i]);
		},
	},
	{
		name: "Lunr",
		settings: "each word as *word*",
		search: (data, query, keys) => {
			const q = query
				.split(/\s+/)
				.filter(Boolean)
				.map((t) => `*${t}*`)
				.join(" ");
			try {
				return lunrIndex(data, keys)
					.search(q)
					.slice(0, TOP)
					.map((r) => data[Number(r.ref)]);
			} catch {
				return [];
			}
		},
	},
];
