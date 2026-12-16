/**
 * The datasets the usefulness cases search: the playground's, with its keys,
 * and CLDR locale names searched like a language picker.
 */
import type { Book, City, Contact, Locale } from "@seaq/test-data";
import books from "@seaq/test-data/books.json";
import cities from "@seaq/test-data/cities.json";
import contacts from "@seaq/test-data/contacts-1k.json";
import locales from "@seaq/test-data/locales.json";
import phrases from "@seaq/test-data/phrases.json";

export type SetName = "cities" | "contacts" | "books" | "phrases" | "locales";

export interface DataSet {
	data: unknown[];
	/** `undefined` searches the items themselves (strings). */
	keys?: string[];
	/** The playground's default, or the picker's. */
	fuzziness: number;
	/** How a case names an item. */
	label: (item: unknown) => string;
}

export const sets: Record<SetName, DataSet> = {
	cities: {
		data: cities,
		keys: ["name", "state"],
		fuzziness: 0.2,
		label: (item) => {
			const c = item as City;
			return [c.name, c.state, c.countryCode].filter(Boolean).join(", ");
		},
	},
	contacts: {
		data: contacts,
		keys: ["givenName", "familyName", "middleName"],
		fuzziness: 0.2,
		label: (item) => {
			const c = item as Contact;
			return `${c.givenName} ${c.familyName}`;
		},
	},
	books: {
		data: books,
		keys: ["title", "author.firstName", "author.lastName"],
		fuzziness: 0.2,
		label: (item) => (item as Book).title,
	},
	phrases: {
		data: phrases,
		fuzziness: 0.2,
		label: (item) => item as string,
	},
	// A language picker's list: no typos, any of the three names
	locales: {
		data: locales,
		keys: ["native", "english", "tag"],
		fuzziness: 0,
		label: (item) => (item as Locale).tag,
	},
};
