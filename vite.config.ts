import { defineConfig } from 'vite-plus';

export default defineConfig({
  test: {
    projects: ['packages/core', 'apps/website'],
  },
  // Formatting matches what Biome did: JS, TS, JSON and CSS, with package.json
  // keys left in place and double quotes in CSS. Markdown and HTML aren't formatted.
  fmt: {
    singleQuote: true,
    printWidth: 100,
    sortPackageJson: false,
    ignorePatterns: ['packages/test-data/data/**', '**/*.md', '**/*.html'],
    overrides: [{ files: ['**/*.css'], options: { singleQuote: false } }],
  },
});
