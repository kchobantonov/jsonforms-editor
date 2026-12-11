import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite-plus";
import { chromium } from "playwright";
import { openEditor } from "./editor-page.ts";

// Production preview tests never run the development dependency optimizer.
const cacheDir = await mkdtemp(join(tmpdir(), "jsonforms-dev-"));
const root = fileURLToPath(new URL("../", import.meta.url));
try {
  const server = await createServer({
    root,
    configFile: join(root, "vite.config.ts"),
    cacheDir,
    optimizeDeps: { force: true },
    server: { host: "127.0.0.1", port: 0, open: false },
  });
  try {
    await server.listen();
    process.env.EDITOR_DEMO_URL = server.resolvedUrls!.local[0];
    const browser = await chromium.launch({ headless: true });
    try {
      for (const integration of ["webcomponent", "native"]) {
        const { page, errors } = await openEditor(
          browser,
          integration,
          { viewport: { width: 1600, height: 1100 } },
          {
            waitForHeading: true,
            onPage: (page) => page.setDefaultTimeout(60_000),
          },
        );
        await page
          .getByRole("heading", { name: "Form Definition", exact: true })
          .waitFor();
        await page.getByRole("treeitem").first().waitFor();
        assert.deepEqual(errors, [], `${integration} development page errors`);
        await page.close();
        console.log(`Passed cold development startup: ${integration}`);
      }
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
} finally {
  await rm(cacheDir, { recursive: true, force: true });
}
