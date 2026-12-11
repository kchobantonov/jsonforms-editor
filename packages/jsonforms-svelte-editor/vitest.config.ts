import { defineConfig } from "vite-plus";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    alias: {
      "@jsonforms-svelte-shadcn-ui": fileURLToPath(
        new URL(
          "../jsonforms-svelte-editor-webcomponent/src/components/ui",
          import.meta.url,
        ),
      ),
    },
  },
  test: {
    name: "editor",
    root: import.meta.dirname,
    environment: "node",
    server: { deps: { inline: [/jsonforms-svelte/] } },
    include: ["tests/**/*.test.ts"],
    maxWorkers: 2,
    coverage: {
      provider: "v8",
      include: ["src/lib/**/*.ts"],
      exclude: ["**/*.d.ts"],
      reporter: ["text-summary", "lcov", "html"],
    },
  },
});
