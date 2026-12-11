import { cpSync } from "node:fs";
import { defineConfig } from "vite-plus";
import { svelte, vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";
export default defineConfig(({ command }) => ({
  define:
    command === "build"
      ? { "process.env.NODE_ENV": JSON.stringify("production") }
      : {},
  base: "./",
  plugins: [
    {
      name: "copy-renderer",
      closeBundle() {
        cpSync(
          new URL(
            "./node_modules/@chobantonov/jsonforms-svelte-shadcn-webcomponent/dist",
            import.meta.url,
          ),
          new URL("./dist/renderer", import.meta.url),
          { recursive: true },
        );
      },
    },
    tailwindcss(),
    svelte({
      preprocess: vitePreprocess({ script: true }),
      dynamicCompileOptions: ({ filename }) => ({
        customElement: filename.endsWith("/EditorElement.svelte"),
      }),
    }),
  ],
  resolve: {
    dedupe: ["svelte"],
    alias: {
      "@jsonforms-svelte-shadcn-ui": fileURLToPath(
        new URL("./src/components/ui", import.meta.url),
      ),
    },
  },
  build: {
    target: "es2022",
    lib: {
      entry: "src/register.ts",
      formats: ["es"],
      fileName: () => "jsonforms-svelte-editor.js",
    },
    sourcemap: true,
  },
}));
