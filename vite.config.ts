import { defineConfig } from 'vite-plus';

export default defineConfig({
  test: {
    projects: ['packages/core', 'apps/website'],
  },
  fmt: {
    singleQuote: true,
    printWidth: 100,
    // Generated fixtures, kept as written.
    ignorePatterns: ['packages/test-data/data/**'],
  },
});
