import { configDefaults, defineConfig } from 'vite-plus';

export default defineConfig({
  test: {
    exclude: [...configDefaults.exclude, 'test/reports/**'],
    coverage: {
      provider: 'v8',
      // Every source file counts, whether or not a test imports it
      include: ['src/**/*.ts'],
      reporter: ['text', 'json-summary'],
      thresholds: { statements: 100, branches: 100, functions: 100, lines: 100 },
    },
  },
  pack: {
    entry: ['src/index.ts'],
    format: ['esm', 'cjs'],
    dts: true,
    fixedExtension: false,
    clean: true,
    sourcemap: true,
    tsconfig: 'tsconfig.build.json',
  },
});
