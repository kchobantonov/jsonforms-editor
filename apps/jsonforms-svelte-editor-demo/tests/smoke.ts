import { openEditor, trackChanges } from "./editor-page.ts";
import type {} from "./browser-types.ts";
import { dragPalette } from "./drag-palette.ts";
import { selectSource } from "./source-selection.ts";
import assert from "node:assert/strict";
import { chromium, type Page } from "playwright";
const browser = await chromium.launch({ headless: true });
let page!: Page;
try {
  const opened = await openEditor(
    browser,
    process.env.EDITOR_INTEGRATION ?? "webcomponent",
    {
      viewport: { width: 1500, height: 1100 },
      permissions: ["clipboard-read", "clipboard-write"],
    },
    {
      onPage: (created) => {
        page = created;
      },
      trace: true,
      stackErrors: true,
      waitForHeading: true,
    },
  );
  page = opened.page;
  const errors = opened.errors;
  const picker = page.getByLabel("Example", { exact: true });
  assert.ok(
    (await picker
      .locator('optgroup[label="Eclipse JSON Forms"] option')
      .count()) > 10,
  );
  await picker.selectOption({ label: "String controls" });
  const preview = page.getByRole("region", { name: "Form Preview" });
  await page.getByRole("radio", { name: "Validate", exact: true }).click();
  const contactName = preview.getByPlaceholder("Family name first", {
    exact: true,
  });
  assert.equal(await contactName.inputValue(), "Marta Oliveira");
  await picker.selectOption("main");
  await trackChanges(page);
  await dragPalette(page, "textarea");
  await page.waitForFunction(() =>
    window.changes
      .at(-1)
      ?.document.uischema.elements?.some(
        (node) => node.scope === "#/properties/notes",
      ),
  );
  assert.equal(
    await page.evaluate(
      () =>
        window.changes
          .at(-1)!
          .document.uischema.elements!.find(
            (node) => node.scope === "#/properties/notes",
          )!.options!.multi,
    ),
    true,
  );
  await page
    .getByRole("button", { name: "Select #/properties/notes", exact: true })
    .click();
  const label = page
    .getByRole("complementary", { name: "Properties" })
    .getByRole("textbox", { name: "Label", exact: true });
  const inspector = page.getByRole("complementary", { name: "Properties" });
  assert.equal(
    await inspector.locator("jsonforms-svelte-shadcn").count(),
    0,
    "inspector uses native JSON Forms",
  );
  assert.equal(
    await label.evaluate(
      (el) => el.getRootNode() === el.closest(".editor")!.getRootNode(),
    ),
    true,
    "inspector shares the editor DOM/theme boundary",
  );
  await label.fill("Notes edited");
  await label.press("Tab");
  await page.waitForFunction(
    () =>
      window.changes
        .at(-1)!
        .document.uischema.elements!.find(
          (node) => node.scope === "#/properties/notes",
        )!.label === "Notes edited",
  );
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await page.getByRole("button", { name: "JSON Model", exact: true }).click();
  await page.locator(".monaco-editor textarea").waitFor();
  await selectSource(page, "schema");
  await page.locator(".monaco-editor").click({ position: { x: 140, y: 30 } });
  await page.keyboard.press("Control+Home");
  await page.keyboard.press("ControlOrMeta+a");
  await page.evaluate(
    (text) => navigator.clipboard.writeText(text),
    '{"type":"object","properties":{"fromSource":{"type":"string"}}}',
  );
  await page.keyboard.press("ControlOrMeta+v");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await page.waitForFunction(
    () => window.changes.at(-1)!.document.schema.properties.fromSource,
  );
  await page.getByRole("radio", { name: "Design", exact: true }).click();
  await page.getByRole("button", { name: "fromSource", exact: true }).waitFor();
  await page.getByRole("button", { name: "JSON Model", exact: true }).click();
  // Invalid drafts are retained and prevent visual mutation.
  await page.locator(".monaco-editor").click({ position: { x: 140, y: 30 } });
  await page.keyboard.press("ControlOrMeta+a");
  await page.evaluate(() => navigator.clipboard.writeText("{invalid"));
  await page.keyboard.press("ControlOrMeta+v");
  await page.getByRole("button", { name: "Apply", exact: true }).click();
  await page
    .locator('[aria-label="Components"].palette-locked')
    .waitFor({ state: "attached" });
  assert.ok(
    (await page
      .locator('[aria-label="Components"] .palette-row[aria-disabled="true"]')
      .count()) > 0,
  );
  await picker.selectOption("spec-string-controls");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  assert.equal(await picker.inputValue(), "main");
  await picker.selectOption("combinator-properties");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Discard changes", exact: true })
    .click();
  await page.locator(".category-tab").first().waitFor();
  await page.locator(".category-tab").last().click();
  await dragPalette(page, "Group");
  await page.screenshot({
    path: "/tmp/editor-working-slice.png",
    fullPage: true,
  });
  assert.deepEqual(errors, []);
  console.log(
    "Passed: example loading, real samples, insertion, inspector edit, undo/redo, Monaco Apply/Revert, draft lock, and tabs.",
  );
} catch (error) {
  await page
    ?.screenshot({ path: "/tmp/editor-smoke-failure.png", fullPage: true })
    .catch(() => {});
  await page
    ?.context()
    .tracing.stop({ path: "/tmp/editor-smoke-trace.zip" })
    .catch(() => {});
  throw error;
} finally {
  await browser.close();
}
