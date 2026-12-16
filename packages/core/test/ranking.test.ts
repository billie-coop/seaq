/**
 * The ranking rules behind the usefulness cases, one example each:
 * contiguous and whole-word matches over scattered ones.
 */
import { describe, expect, test } from "vite-plus/test";
import { seaq } from "../src/index";
import { lowercase, planQuery, scoreString } from "../src/score";

function score(target: string, query: string, fuzziness = 0): number {
	return scoreString(
		planQuery(query),
		target,
		lowercase(target),
		-1,
		fuzziness,
	);
}

describe("word starts", () => {
	test("any character that isn't a letter or digit starts a word", () => {
		const spaced = score("abc xyz", "xyz");
		for (const separator of ["(", "-", "/", "\u00a0", "—", "（", "、", "："]) {
			expect(score(`abc${separator}xyz`, "xyz")).toBe(spaced);
		}
	});

	test("letters and digits don't, in any script", () => {
		expect(score("abcxyz", "xyz")).toBeLessThan(score("abc xyz", "xyz"));
		expect(score("абвxyz", "xyz")).toBeLessThan(score("абв xyz", "xyz"));
		expect(score("１xyz", "xyz")).toBeLessThan(score("１ xyz", "xyz"));
	});

	test("a region in parentheses is a word: canada", () => {
		const locales = [
			"Català (Andorra) Catalan (Andorra) ca-AD",
			"English (Canada) English (Canada) en-CA",
		];
		expect(seaq(locales, "canada", { fuzziness: 0 })[0]).toBe(locales[1]);
	});
});

describe("runs", () => {
	test("a word found whole beats one spread over the target", () => {
		const list = [
			"Português (Brasil) Portuguese (Brazil)",
			"Congo-Brazzaville",
		];
		expect(seaq(list, "brazil", { fuzziness: 0 })[0]).toBe(list[0]);
	});

	test("a whole word beats the start of a longer one", () => {
		expect(seaq(["Yorkdale Park", "East York PA"], "york pa")[0]).toBe(
			"East York PA",
		);
	});

	test("a prefix beats initials", () => {
		expect(seaq(["Judith Long", "Julie Cook"], "jul")[0]).toBe("Julie Cook");
	});

	test("initials still beat letters scattered mid-word", () => {
		expect(seaq(["Nyack NY", "New York City NY"], "nyc")[0]).toBe(
			"New York City NY",
		);
	});

	test("an occurrence mid-word still competes with initials", () => {
		// "api" is in "therapist", but the initials score more
		expect(
			seaq(["therapist", "Application Programming Interface"], "api")[0],
		).toBe("Application Programming Interface");
	});
});

describe("the first-letter bonus", () => {
	test("narrows the gap to 1 without closing it", () => {
		expect(score("Portland OR", "portland or")).toBeLessThan(1);
		expect(score("Portland OR", "portland or")).toBeGreaterThan(
			score("Portland", "portland or"),
		);
	});
});

describe("swaps", () => {
	test("a swapped pair counts as a typo, not a run", () => {
		expect(seaq(["Temixco", "Mexicali"], "mexico")[0]).toBe("Mexicali");
		expect(seaq(["Jeffrey Miller", "Noah Jimenez"], "jim")[0]).toBe(
			"Noah Jimenez",
		);
	});
});

describe("accents", () => {
	test("plain letters find accented ones", () => {
		expect(seaq(["Montgomery", "Montréal"], "montreal")[0]).toBe("Montréal");
		expect(seaq(["Lake Zurich", "Zürich"], "zurich")[0]).toBe("Zürich");
		expect(seaq(["Łódź", "Lodi"], "lodz", { fuzziness: 0 })).toEqual(["Łódź"]);
		expect(seaq(["Øresund"], "oresund")).toEqual(["Øresund"]);
	});

	test("accents typed find plain letters, and prefer the accented", () => {
		expect(seaq(["Zurich", "Zürich"], "zürich")).toEqual(["Zürich", "Zurich"]);
	});

	test("highlights keep their positions", () => {
		const [result] = seaq(["Ça va, Montréal"], "montreal", {
			includeMatches: true,
		});
		expect(result?.matches[0]?.indices).toEqual([[7, 14]]);
	});

	test("characters without a plain form are kept", () => {
		expect(lowercase("Straße ×÷ æ")).toBe("straße ×÷ æ");
	});
});

describe("missing letters", () => {
	test("an extra letter doesn't strand the rest of the word", () => {
		const list = [
			"Lamb — Christopher Moore",
			"Right Ho Jeeves — P.D Woodhouse",
		];
		expect(seaq(list, "wodehouse")[0]).toBe(list[1]);
		expect(score("Woodhouse", "wodehouse", 0.2)).toBeGreaterThan(0.3);
	});
});
