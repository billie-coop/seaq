/**
 * Searches people make, with the results they'd want: well-known cities,
 * names in a contact list, a language picker. A result is named by its
 * set's label; a pattern ending in `*` matches labels starting with the rest.
 *
 * `known` marks a case seaq gets wrong today, with the reason: its test
 * expects the failure, so fixing the ranking flips it, and the mark goes.
 */
import type { SetName } from "./sets";

export type Check =
	/** The first result is one of these. */
	| { first: string[] }
	/** The first results are these, in any order. */
	| { top: string[] }
	/** `above` is found, and ranks above `below` (or `below` isn't found). */
	| { above: string; below: string };

export interface Case {
	set: SetName;
	query: string;
	/** Overrides the set's fuzziness. */
	fuzziness?: number;
	check: Check;
	known?: string;
}

// Reasons seaq 2.0 gets a case wrong
const BOUNDARY =
	"only a space starts a word, so '(Canada)' or '-ES' never counts as one";
const ACRONYM =
	"a letter at a word start (0.9) outscores continuing a run (0.8), so scattered initials beat a prefix";
const DIACRITICS = "accented letters don't match their plain forms";
const SWAPS = "swapped pairs score as runs, barely penalized";
const GREEDY =
	"each letter goes to its earliest occurrence, so one extra letter can strand the rest";

export const cases: Case[] = [
	// Cities: the well-known city first, then its namesakes
	{ set: "cities", query: "london", check: { first: ["London, GB"] } },
	{ set: "cities", query: "paris", check: { first: ["Paris, FR"] } },
	{ set: "cities", query: "berlin", check: { first: ["Berlin, DE"] } },
	{ set: "cities", query: "madrid", check: { first: ["Madrid, ES"] } },
	{ set: "cities", query: "dublin", check: { first: ["Dublin, IE"] } },
	{
		set: "cities",
		query: "new york",
		check: {
			top: [
				"New York City, NY, US",
				"East New York, NY, US",
				"West New York, NJ, US",
			],
		},
	},
	{
		set: "cities",
		query: "los angeles",
		check: {
			top: [
				"Los Angeles, CA, US",
				"Lake Los Angeles, CA, US",
				"East Los Angeles, CA, US",
			],
		},
	},
	{
		set: "cities",
		query: "san fran",
		check: { first: ["San Francisco, CA, US"] },
	},
	{ set: "cities", query: "st louis", check: { first: ["St. Louis, MO, US"] } },
	{ set: "cities", query: "chicago", check: { first: ["Chicago, IL, US"] } },
	{ set: "cities", query: "nyc", check: { first: ["New York City, NY, US"] } },
	{ set: "cities", query: "paris tx", check: { first: ["Paris, TX, US"] } },
	{ set: "cities", query: "edinbrugh", check: { first: ["Edinburgh, GB"] } },
	{ set: "cities", query: "amsterdma", check: { first: ["Amsterdam, NL"] } },
	{ set: "cities", query: "barcelna", check: { first: ["Barcelona, ES"] } },
	{
		set: "cities",
		query: "manch",
		check: { above: "Manchester, GB", below: "Mancha Real, ES" },
	},
	{
		set: "cities",
		query: "portland or",
		check: { above: "North Portland, OR, US", below: "Portland, GB" },
		known:
			"'or' is matched again inside 'Portland', and the first-letter bonus evens out the rest",
	},
	{
		set: "cities",
		query: "york pa",
		check: { above: "East York, PA, US", below: "Yorkdale-Glen Park, ON, CA" },
		known: "a whole word 'York' earns nothing over the prefix of 'Yorkdale'",
	},
	{
		set: "cities",
		query: "phila",
		check: { above: "Philomath, OR, US", below: "Penn Hills, PA, US" },
		known: ACRONYM,
	},
	{
		set: "cities",
		query: "bern",
		fuzziness: 0,
		check: { above: "Bernburg, DE", below: "Berlin, NH, US" },
		known: ACRONYM,
	},
	{
		set: "cities",
		query: "rome",
		check: { above: "Romeoville, IL, US", below: "Rockland, ME, US" },
		known: ACRONYM,
	},
	{
		set: "cities",
		query: "mexico",
		check: { above: "Mexicali, MX", below: "Temixco, MX" },
		known: SWAPS,
	},
	{
		set: "cities",
		query: "ulm",
		check: { above: "Ulricehamn, SE", below: "Lummen, BE" },
		known: SWAPS,
	},
	{
		set: "cities",
		query: "montreal",
		check: { first: ["Montréal, QC, CA"] },
		known: DIACRITICS,
	},
	{
		set: "cities",
		query: "zurich",
		check: { first: ["Zürich, CH"] },
		known: DIACRITICS,
	},
	{
		set: "cities",
		query: "koln",
		check: { first: ["Köln, DE"] },
		known: DIACRITICS,
	},
	{
		set: "cities",
		query: "san jose",
		check: { above: "San José del Cabo, MX", below: "Saint Joseph, MO, US" },
		known: DIACRITICS,
	},

	// Contacts: a first name finds the people with it, before near misses
	{ set: "contacts", query: "julie cook", check: { first: ["Julie Cook"] } },
	{ set: "contacts", query: "cook julie", check: { first: ["Julie Cook"] } },
	{
		set: "contacts",
		query: "jeff miller",
		check: { first: ["Jeffrey Miller"] },
	},
	{
		set: "contacts",
		query: "nakamra",
		check: {
			top: [
				"* Nakamura",
				"* Nakamura",
				"* Nakamura",
				"* Nakamura",
				"* Nakamura",
			],
		},
	},
	{
		set: "contacts",
		query: "cook",
		check: { top: ["* Cook", "* Cook", "* Cook", "* Cook", "* Cook"] },
	},
	{ set: "contacts", query: "chris", check: { first: ["Chris*"] } },
	{ set: "contacts", query: "lee", check: { first: ["* Lee", "Lee *"] } },
	{
		set: "contacts",
		query: "jul",
		check: { first: ["Julie *"] },
		known: ACRONYM,
	},
	{
		set: "contacts",
		query: "jon",
		check: { first: ["Jonathan *"] },
		known: ACRONYM,
	},
	{
		set: "contacts",
		query: "sam",
		check: { first: ["Samuel *"] },
		known: ACRONYM,
	},
	{
		set: "contacts",
		query: "jim",
		check: { first: ["* Jimenez"] },
		known: SWAPS,
	},

	// Books, by title or author
	{
		set: "books",
		query: "jeeves",
		check: { top: ["Right Ho Jeeves", "Thank You Jeeves"] },
	},
	{ set: "books", query: "old man", check: { first: ["Old Man's War"] } },
	{ set: "books", query: "scalzi", check: { first: ["Old Man's War"] } },
	{
		set: "books",
		query: "wodehouse",
		check: {
			top: ["Right Ho Jeeves", "The Code of the Wooster", "Thank You Jeeves"],
		},
		known: GREEDY,
	},

	// Phrases: acronyms and words
	{ set: "phrases", query: "nyc", check: { first: ["New York City"] } },
	{
		set: "phrases",
		query: "gui",
		check: { first: ["Graphical User Interface"] },
	},
	{
		set: "phrases",
		query: "api",
		check: { first: ["Application Programming Interface"] },
	},
	{
		set: "phrases",
		query: "fbi",
		check: { first: ["Federal Bureau of Investigation"] },
	},
	{
		set: "phrases",
		query: "nasa",
		check: { first: ["National Aeronautics & Space Administration"] },
	},
	{ set: "phrases", query: "ml", check: { first: ["Machine Learning"] } },
	{ set: "phrases", query: "un", check: { first: ["United Nations"] } },
	{
		set: "phrases",
		query: "carolina",
		check: { top: ["North Carolina", "South Carolina"] },
	},

	// A language picker: native or English name, or the tag
	{ set: "locales", query: "deutsch", check: { first: ["de-*"] } },
	{ set: "locales", query: "german", check: { first: ["de-*"] } },
	{ set: "locales", query: "dutch", check: { first: ["nl-*"] } },
	{ set: "locales", query: "norsk", check: { first: ["nb-*"] } },
	{ set: "locales", query: "japan", check: { first: ["ja-JP"] } },
	{ set: "locales", query: "日本", check: { first: ["ja-JP"] } },
	{ set: "locales", query: "en-gb", check: { first: ["en-GB"] } },
	{ set: "locales", query: "fr-ca", check: { first: ["fr-CA"] } },
	{ set: "locales", query: "pt-br", check: { first: ["pt-BR"] } },
	{ set: "locales", query: "english uk", check: { first: ["en-GB"] } },
	{ set: "locales", query: "spanish mexico", check: { first: ["es-MX"] } },
	{
		set: "locales",
		query: "united states",
		check: { top: ["en-US", "es-US"] },
	},
	{
		set: "locales",
		query: "canada",
		check: { top: ["en-CA", "fr-CA"] },
		known: BOUNDARY,
	},
	{
		set: "locales",
		query: "brazil",
		check: { first: ["pt-BR"] },
		known: BOUNDARY,
	},
	{
		set: "locales",
		query: "india",
		check: { first: ["en-IN"] },
		known: BOUNDARY,
	},
	{
		set: "locales",
		query: "taiwan",
		check: { first: ["zh-Hant-TW"] },
		known: BOUNDARY,
	},
	{
		set: "locales",
		query: "spain",
		check: { above: "es-ES", below: "es-CU" },
		known: BOUNDARY,
	},
	{
		set: "locales",
		query: "us",
		check: { top: ["en-US", "es-US"] },
		known: BOUNDARY,
	},
	{
		set: "locales",
		query: "uk",
		check: { top: ["uk-UA", "en-GB"] },
		known: BOUNDARY,
	},
	{
		set: "locales",
		query: "chinese",
		check: { first: ["zh-*"] },
		known: ACRONYM,
	},
	{
		set: "locales",
		query: "es",
		check: { first: ["es-*"] },
		known: ACRONYM,
	},
	{
		set: "locales",
		query: "francais",
		check: { top: ["fr-*", "fr-*", "fr-*", "fr-*", "fr-*"] },
		known: DIACRITICS,
	},
	{
		set: "locales",
		query: "espanol",
		check: { top: ["es-*", "es-*", "es-*", "es-*", "es-*"] },
	},
];
