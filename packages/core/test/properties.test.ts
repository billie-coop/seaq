/**
 * Ranking properties, checked on random records and words from the test
 * data (seeded, so a failure repeats).
 */
import type { City, Contact } from "@seaq/test-data";
import { describe, expect, test } from "vite-plus/test";
import { seaq } from "../src/index";
import { random } from "./usefulness/generated";
import { sets } from "./usefulness/sets";
import { plain } from "./usefulness/sweep";

const TRIALS = 200;
const rnd = random(7);
const pick = <T>(items: T[]) => items[Math.floor(rnd() * items.length)]!;

const contacts = sets.contacts.data as Contact[];
const cities = sets.cities.data as City[];

// Hundreds of searches over 20,000 cities: about 5 s on CI with coverage
describe("on random records", { timeout: 30_000 }, () => {
	test("an exact match ranks first", () => {
		for (let t = 0; t < TRIALS; t++) {
			const c = pick(contacts);
			const name = `${c.givenName} ${c.familyName}`.toLowerCase();
			const [found] = seaq(contacts, name, { keys: sets.contacts.keys });
			expect(`${found?.givenName} ${found?.familyName}`.toLowerCase()).toBe(
				name,
			);

			const city = pick(cities).name.toLowerCase();
			const [first] = seaq(cities, city, { keys: sets.cities.keys });
			expect(first?.name.toLowerCase()).toBe(city);
		}
	});

	test("accented and unaccented queries find the same city", () => {
		const accented = cities.filter(
			(c) => plain(c.name) !== c.name.toLowerCase(),
		);
		for (let t = 0; t < TRIALS; t++) {
			const city = pick(accented);
			const options = { keys: sets.cities.keys };
			const [typed] = seaq(cities, city.name.toLowerCase(), options);
			const [unaccented] = seaq(cities, plain(city.name), options);
			// The accent typed finds that very name; without it, a namesake
			// spelled either way ("Benito Juarez", "Benito Juárez") may tie
			expect(typed?.name).toBe(city.name);
			expect(plain(unaccented?.name ?? "")).toBe(plain(city.name));
		}
	});

	test("a whole word beats its letters scattered across words", () => {
		const words = [
			...new Set(cities.flatMap((c) => plain(c.name).split(" "))),
		].filter((w) => /^[a-z]{4,8}$/.test(w));
		for (let t = 0; t < TRIALS; t++) {
			const word = pick(words);
			const fillers: string[] = [];
			while (fillers.length < word.length) {
				const f = pick(words);
				if (!f.includes(word)) fillers.push(f);
			}
			// One of the word's letters inside each filler, after its first
			const scattered = fillers
				.map((f, i) => {
					const at = 1 + Math.floor(rnd() * f.length);
					return f.slice(0, at) + word[i] + f.slice(at);
				})
				.join(" ");
			if (scattered.includes(word)) continue;
			const whole = [...fillers];
			whole.splice(Math.floor(rnd() * (fillers.length + 1)), 0, word);
			const list = [scattered, whole.join(" ")];
			expect(seaq(list, word, { fuzziness: 0 })[0]).toBe(list[1]);
		}
	});
});
