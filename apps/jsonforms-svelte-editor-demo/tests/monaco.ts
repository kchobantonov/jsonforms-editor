import { openEditor } from "./editor-page.ts";
import { selectSource } from "./source-selection.ts";
import assert from "node:assert/strict";
import { chromium, type Page } from "playwright";
const browser = await chromium.launch({ headless: true });
let page!: Page;
try {
  const opened = await openEditor(
    browser,
    process.env.EDITOR_INTEGRATION,
    {
      viewport: { width: 1500, height: 1100 },
    },
    {
      onPage: (created) => {
        page = created;
      },
      trace: true,
      stackErrors: true,
    },
  );
  page = opened.page;
  const errors = opened.errors;
  await page.locator("#example").selectOption("main");
  await page.getByRole("button", { name: "JSON Model", exact: true }).click();
  await page.locator(".monaco-editor textarea").waitFor();
  await selectSource(page, "schema");
  async function replaceSource(text: string) {
    await page.locator(".monaco-editor").click({ position: { x: 140, y: 30 } });
    await page.keyboard.press("Escape");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.insertText(text);
  }
  await replaceSource("{}");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type('"prop');
  await page.keyboard.press("Control+Space");
  await page
    .locator(".suggest-widget.visible .monaco-list-row")
    .filter({ hasText: "properties" })
    .first()
    .waitFor({ timeout: 20000 });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Revert", exact: true }).click();
  await replaceSource('{"type":123}');
  await page
    .locator(".monaco-editor .squiggly-error, .monaco-editor .squiggly-warning")
    .first()
    .waitFor({ timeout: 20000 });
  await page.getByRole("button", { name: "Revert", exact: true }).click();
  await selectSource(page, "data");
  await page.locator(".monaco-editor .view-line").getByText('"Max"').waitFor();
  // The fixture omits the required age field. Its warning signals that the
  // JSON worker has loaded the authored schema for the Data source.
  await page.locator(".monaco-editor .squiggly-warning").first().waitFor();
  await replaceSource("{}");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.type('"first');
  await page.keyboard.press("Control+Space");
  await page
    .locator(".suggest-widget.visible .monaco-list-row")
    .filter({ hasText: "firstName" })
    .first()
    .waitFor({ timeout: 20000 });
  assert.deepEqual(errors, []);
  console.log(
    "Passed: JSON Schema keyword completion, meta-schema diagnostics, and authored-schema data completion.",
  );
} catch (error) {
  await page
    ?.screenshot({ path: "/tmp/editor-monaco-failure.png", fullPage: true })
    .catch(() => {});
  await page
    ?.context()
    .tracing.stop({ path: "/tmp/editor-monaco-trace.zip" })
    .catch(() => {});
  throw error;
} finally {
  await browser.close();
}
