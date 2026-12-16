import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { readFileSync } from "node:fs";
import {
	defaultClientConditions,
	defaultServerConditions,
	defineConfig,
} from "vite-plus";

// The seaq version the playground shows, read from its package.json: a
// published package's package.json isn't one of its exports.
const seaq = JSON.parse(
	readFileSync(
		new URL("../../packages/core/package.json", import.meta.url),
		"utf8",
	),
) as { version: string };

const isolationHeaders = {
	"Cross-Origin-Opener-Policy": "same-origin",
	"Cross-Origin-Embedder-Policy": "require-corp",
};

export default defineConfig({
	plugins: [react(), tailwindcss()],
	define: { __SEAQ_VERSION__: JSON.stringify(seaq.version) },
	// @billie-coop/seaq resolves to its source (packages/core/src) through the
	// @billie-coop/source condition, so the site and its tests need no build of
	// it first.
	resolve: {
		conditions: ["@billie-coop/source", ...defaultClientConditions],
	},
	ssr: {
		resolve: {
			conditions: ["@billie-coop/source", ...defaultServerConditions],
		},
	},
	// Set DOCS_BASE for subpath deploys (GitHub Pages uses /seaq/)
	base: process.env.DOCS_BASE || "/",
	// Off the common dev-port ranges (3000/5173/8080) so this doesn't collide
	// with other local Vite projects.
	// Cross-origin isolation lifts the browser's performance.now() clamping
	// (100µs in Chrome otherwise) so sub-millisecond timings are readable.
	// GitHub Pages can't send these headers, so the live site stays coarse.
	server: { port: 5417, headers: isolationHeaders },
	preview: { port: 5417, headers: isolationHeaders },
});
