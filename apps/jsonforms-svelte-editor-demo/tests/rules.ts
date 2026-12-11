import { openClipboardEditor, requestedIntegrations } from "./editor-page.ts";
import { dragPalette } from "./drag-palette.ts";
import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch();
try {
  for (const integration of requestedIntegrations()) {
    const { page, errors } = await openClipboardEditor(browser, integration);
    await dragPalette(page, "text");
    await page
      .getByRole("button", { name: "Select #/properties/text", exact: true })
      .click();
    const props = page.getByRole("complementary", {
      name: "Properties",
      exact: true,
    });
    await props.getByRole("button", { name: "Add rule", exact: true }).click();
    await props.getByRole("textbox", { name: "Value", exact: true }).fill("BG");
    await props
      .getByRole("button", { name: "Apply rule", exact: true })
      .click();
    await page
      .locator(".design-node")
      .getByRole("button", { name: "Edit rule", exact: true })
      .waitFor();
    await page.getByRole("radio", { name: "Validate", exact: true }).click();
    const preview = page.getByRole("region", {
      name: "Form Preview",
      exact: true,
    });
    assert.equal(await preview.getByRole("textbox").count(), 0);
    await props.getByRole("button", { name: "Edit rule", exact: true }).click();
    await props.getByRole("button", { name: "JSON", exact: true }).click();
    const monaco = props.locator(".monaco-editor");
    async function selectRuleJSON() {
      await monaco.waitFor();
      await monaco.click({ position: { x: 80, y: 25 } });
      await page.keyboard.press("ControlOrMeta+A");
    }
    await selectRuleJSON();
    await page.evaluate(async () =>
      navigator.clipboard.writeText(
        JSON.stringify(
          {
            effect: "READONLY",
            condition: { scope: "#", schema: {}, failWhenUndefined: true },
          },
          null,
          2,
        ),
      ),
    );
    await page.keyboard.press("ControlOrMeta+V");
    await props
      .getByRole("button", { name: "Apply rule", exact: true })
      .click();
    await preview.getByRole("textbox").waitFor();
    await preview.locator("input[readonly], textarea[readonly]").waitFor();
    assert.equal(await preview.getByRole("textbox").isEditable(), false);
    for (const effect of ["HIDE", "SHOW", "DISABLE", "ENABLE", "WRITABLE"]) {
      await props
        .getByRole("button", { name: "Edit rule", exact: true })
        .click();
      const toggle = props.getByRole("button", { name: "JSON", exact: true });
      if ((await toggle.getAttribute("aria-pressed")) !== "true")
        await toggle.click();
      await selectRuleJSON();
      await page.evaluate(
        async (effect) =>
          navigator.clipboard.writeText(
            JSON.stringify({ effect, condition: { scope: "#", schema: {} } }),
          ),
        effect,
      );
      await page.keyboard.press("ControlOrMeta+V");
      await props
        .getByRole("button", { name: "Apply rule", exact: true })
        .click();
      if (effect === "HIDE")
        await preview.getByRole("textbox").waitFor({ state: "hidden" });
      else {
        await preview.getByRole("textbox").waitFor();
        if (effect === "DISABLE")
          await preview.locator("input:disabled").waitFor();
        else
          await preview
            .locator("input:not(:disabled):not([readonly])")
            .waitFor();
      }
    }
    await props.getByRole("button", { name: "Edit rule", exact: true }).click();
    await selectRuleJSON();
    await page.evaluate(async () => navigator.clipboard.writeText("{"));
    await page.keyboard.press("ControlOrMeta+V");
    await props
      .getByRole("button", { name: "Apply rule", exact: true })
      .click();
    await props.getByRole("alert").waitFor();
    await props
      .getByRole("button", { name: "Revert rule", exact: true })
      .click();
    await props
      .getByRole("button", { name: "Remove rule", exact: true })
      .click();
    await props
      .getByRole("button", { name: "Add rule", exact: true })
      .waitFor();
    assert.equal(
      await page
        .locator(".design-node")
        .getByRole("button", { name: "Edit rule", exact: true })
        .count(),
      0,
    );
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await page
      .locator(".design-node")
      .getByRole("button", { name: "Edit rule", exact: true })
      .waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      `Passed ${integration}: visual rule, JSON, marker, Preview readonly and remove/undo.`,
    );
  }
} finally {
  await browser.close();
}
