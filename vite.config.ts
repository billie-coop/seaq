import { defineConfig } from 'vite-plus';

// Lint and format stay on Biome (biome.json) until Oxfmt reaches 1.0.
export default defineConfig({
  test: {
    projects: ['packages/core', 'apps/website'],
  },
});
