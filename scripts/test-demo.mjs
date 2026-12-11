import { spawn } from "node:child_process";
import { withDemoPreview } from "./demo-preview.mjs";
const pages = process.argv.includes("--pages");
await withDemoPreview(
  { base: pages ? "/jsonforms-editor/" : "/" },
  async (url) => {
    const args = pages
      ? [
          "--filter",
          "jsonforms-svelte-editor-demo",
          "exec",
          "node",
          "--experimental-strip-types",
          "tests/npm-consumer.ts",
        ]
      : ["test:browser"];
    const test = spawn("pnpm", args, {
      stdio: "inherit",
      env: { ...process.env, EDITOR_DEMO_URL: url },
    });
    const code = await new Promise((resolve, reject) => {
      test.on("error", reject);
      test.on("exit", resolve);
    });
    if (code !== 0) throw new Error(`Demo tests exited with ${code}`);
  },
);
