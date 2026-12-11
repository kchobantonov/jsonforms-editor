import { defineConfig } from "vite-plus";
import { viteStaticCopy } from "vite-plugin-static-copy";
import { svelte, vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
export default defineConfig({
  base: "./",
  optimizeDeps: {
    // Keep renderer CSS and aliased .svelte.ts UI modules in Vite's normal transform pipeline.
    exclude: ["@chobantonov/jsonforms-svelte-shadcn"],
    // The excluded renderer imports this CommonJS peer, which still needs conversion.
    include: [
      "@chobantonov/jsonforms-svelte-editor > @chobantonov/jsonforms-svelte-shadcn > ajv",
    ],
  },
  plugins: [
    tailwindcss(),
    svelte({ preprocess: vitePreprocess({ script: true }) }),
    viteStaticCopy({
      targets: [
        {
          src: "../../packages/jsonforms-svelte-editor-webcomponent/dist/**/*",
          dest: "editor",
          // Strip packages/<webcomponent>/dist, retaining renderer and worker subdirectories.
          rename: { stripBase: 3 },
        },
      ],
    }),
  ],
  resolve: {
    dedupe: ["svelte"],
    alias: {
      "@jsonforms-svelte-shadcn-ui": fileURLToPath(
        new URL(
          "../../packages/jsonforms-svelte-editor-webcomponent/src/components/ui",
          import.meta.url,
        ),
      ),
    },
  },
  build: { target: "es2022" },
});
