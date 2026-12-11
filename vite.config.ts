import { defineConfig } from "vite-plus";

const generated = [
  "**/node_modules/**",
  "**/dist/**",
  "**/coverage/**",
  "**/build/**",
  "**/.svelte-kit/**",
  ".fallow/**",
  "packages/jsonforms-svelte-editor-webcomponent/src/components/ui/**",
  "**/CHANGELOG.md",
];

export default defineConfig({
  test: {
    projects: ["packages/jsonforms-svelte-editor/vitest.config.ts"],
    maxWorkers: 2,
    coverage: {
      provider: "v8",
      include: ["packages/jsonforms-svelte-editor/src/lib/**/*.ts"],
      exclude: ["**/*.d.ts"],
      reporter: ["text-summary", "lcov", "html"],
      reportsDirectory: "coverage",
    },
  },
  lint: {
    plugins: ["oxc", "typescript", "unicorn"],
    categories: { correctness: "warn" },
    env: { browser: true, node: true, es2024: true },
    ignorePatterns: generated,
    options: { typeAware: false, typeCheck: false },
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
  },
  fmt: {
    printWidth: 80,
    sortPackageJson: false,
    svelte: true,
    ignorePatterns: [...generated, "pnpm-lock.yaml"],
  },
});
