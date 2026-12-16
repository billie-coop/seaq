import { defineConfig } from "vite-plus";

export default defineConfig({
	test: {
		projects: ["packages/core", "apps/website"],
	},
	// The co-op's code style (github.com/billie-coop/oss): tabs, double quotes,
	// semicolons, trailing commas, lines up to 80 characters. Oxfmt's default
	// width is 100, so 80 is set here. JS, TS, JSON and CSS are formatted, with
	// package.json keys left in place. Markdown and HTML aren't formatted.
	fmt: {
		useTabs: true,
		semi: true,
		trailingComma: "all",
		printWidth: 80,
		sortPackageJson: false,
		ignorePatterns: ["packages/test-data/data/**", "**/*.md", "**/*.html"],
	},
});
