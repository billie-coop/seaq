import { defineConfig } from 'vite-plus';

// Comparison tables for the docs: `bun run report [filter]`. The tables are
// console output, which Vitest 5 hides for passing tests unless silent is off.
export default defineConfig({
  test: { include: ['test/reports/**/*.test.ts'], silent: false },
});
