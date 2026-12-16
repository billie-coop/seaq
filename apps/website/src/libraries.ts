import { version as seaqVersion } from "../../../packages/core/package.json";
import { workspaces } from "../../../package.json";
import type { EngineKey } from "./App";

const { catalog } = workspaces;
const seaqV1Version = catalog["seaq-v1"].replace(/^npm:seaq@/, "");

/** Where each library lives, and the version this page runs. */
export const libraries: Record<EngineKey, { repo: string; version: string }> = {
	seaq: { repo: "https://github.com/billie-coop/seaq", version: seaqVersion },
	seaqv1: {
		repo: `https://github.com/billie-coop/seaq/tree/v${seaqV1Version}`,
		version: seaqV1Version,
	},
	fuzzysort: {
		repo: "https://github.com/farzher/fuzzysort",
		version: catalog.fuzzysort,
	},
	fuse: { repo: "https://github.com/krisk/Fuse", version: catalog["fuse.js"] },
	minisearch: {
		repo: "https://github.com/lucaong/minisearch",
		version: catalog.minisearch,
	},
	ufuzzy: {
		repo: "https://github.com/leeoniya/uFuzzy",
		version: catalog["@leeoniya/ufuzzy"],
	},
	lunr: { repo: "https://github.com/olivernn/lunr.js", version: catalog.lunr },
};
