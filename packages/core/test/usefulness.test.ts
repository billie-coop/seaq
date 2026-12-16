/**
 * Searches people make and the results they'd want (test/usefulness/cases.ts).
 * `bun run report usefulness` compares them with seaq 1.x.
 */
import { describe, expect, test } from "vite-plus/test";
import { seaq } from "../src/index";
import { cases } from "./usefulness/cases";
import { judge, results, type Search } from "./usefulness/run";

const search: Search = (data, query, keys, fuzziness) =>
	seaq(data, query, { keys, fuzziness });

describe("usefulness", () => {
	for (const c of cases) {
		const name = `${c.set}: ${c.query}`;
		const run = () => expect(judge(results(search, c), c.check)).toBeNull();
		if (c.known) test.fails(`${name} (known: ${c.known})`, run);
		else test(name, run);
	}
});
