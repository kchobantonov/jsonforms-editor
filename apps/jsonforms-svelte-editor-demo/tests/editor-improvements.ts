import { requestedIntegrations } from "./editor-page.ts";
import { openEditor, selectOptions, trackChanges } from "./editor-page.ts";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { dragPalette } from "./drag-palette.ts";
const browser = await chromium.launch();
try {
  for (const integration of requestedIntegrations()) {
    const { page, errors } = await openEditor(browser, integration, {
      viewport: { width: 1800, height: 1100 },
    });
    const palette = page.getByRole("complementary", {
      name: "Components",
      exact: true,
    });
    const text = palette.locator('.drag-item[aria-label="text"]');
    await text.click();
    assert.equal(
      await page.locator(".sample-select").count(),
      0,
      "Palette clicks do not add elements",
    );
    await palette.getByRole("searchbox").fill("horizontal");
    assert.equal(await palette.locator(".drag-item").count(), 1);
    await palette.getByText("Horizontal Layout", { exact: true }).waitFor();
    await palette.getByRole("searchbox").fill("");
    await dragPalette(page, "VerticalLayout");
    await dragPalette(page, "text");
    await page.locator(".sample-select").waitFor();
    await page.locator(".sample-select").click();
    await page.screenshot({ path: `/tmp/editor-selected-${integration}.png` });
    const properties = page.getByRole("complementary", {
      name: "Properties",
      exact: true,
    });
    await properties
      .getByRole("button", { name: "Field", exact: true })
      .waitFor();
    const type = properties.getByRole("combobox", {
      name: "Type",
      exact: true,
    });
    await type.click();
    await selectOptions(page, "integer", "string");
    assert.equal(
      await properties
        .getByRole("button", { name: "Field", exact: true })
        .getAttribute("aria-expanded"),
      "true",
    );
    const defaultField = properties.locator('[data-slot="field"]').filter({
      has: page.getByRole("textbox", { name: "Default value", exact: true }),
    });
    const defaultValue = defaultField.getByRole("textbox");
    const clearDefault = defaultField.getByRole("button", {
      name: "Clear value",
      exact: true,
    });
    assert.equal(await clearDefault.count(), 0);
    await trackChanges(page);
    await defaultValue.fill("0");
    await defaultField
      .getByRole("button", { name: "Apply value", exact: true })
      .click();
    await page.waitForFunction(
      () =>
        window.changes.at(-1)?.document.schema.properties.text.default === 0,
    );
    const clearOpacity = () =>
      clearDefault.evaluate(async (button) => {
        await Promise.all(
          button.getAnimations().map(({ finished }) => finished),
        );
        return getComputedStyle(button).opacity;
      });
    await page.mouse.move(0, 0);
    assert.equal(await clearOpacity(), "0");
    await defaultValue.hover();
    assert.equal(await clearOpacity(), "1");
    await page.mouse.move(0, 0);
    await defaultValue.focus();
    assert.equal(await clearOpacity(), "1");
    await defaultValue.press("Tab");
    assert.ok(
      await clearDefault.evaluate((button) => button.matches(":focus")),
    );
    await clearDefault.press("Enter");
    await page.waitForFunction(
      () =>
        !Object.hasOwn(
          window.changes.at(-1)!.document.schema.properties.text,
          "default",
        ),
    );
    assert.ok(await defaultValue.evaluate((input) => input.matches(":focus")));
    assert.equal(await clearDefault.count(), 0);
    const undo = page.getByRole("button", { name: "Undo", exact: true });
    await undo.click();
    await page.locator(".sample-select").click();
    assert.equal(await defaultValue.inputValue(), "0");
    const clearType = properties
      .locator(".schema-type-editor")
      .getByRole("button", {
        name: "Clear value",
        exact: true,
      });
    await type.hover();
    await clearType.click();
    await page.waitForFunction(
      () =>
        !Object.hasOwn(
          window.changes.at(-1)!.document.schema.properties.text,
          "type",
        ),
    );
    assert.notEqual(await type.getAttribute("aria-expanded"), "true");
    await undo.click();
    const tree = page.getByRole("complementary", {
      name: "Schema tree",
      exact: true,
    });
    const row = page.locator(
      '[data-schema-pointer="#/properties/text"] > .schema-tree-row',
    );
    await row.getByRole("button", { name: "Rename text", exact: true }).click();
    assert.equal(await page.getByRole("dialog").count(), 0);
    await row
      .getByRole("textbox", { name: "Name", exact: true })
      .fill("quantity");
    await row
      .getByRole("textbox", { name: "Name", exact: true })
      .press("Enter");
    await tree.getByRole("searchbox").fill("quantity");
    await page
      .locator('[data-schema-pointer="#/properties/quantity"]')
      .waitFor();
    await tree.getByRole("searchbox").fill("missing");
    await tree.getByText("No matching fields.").waitFor();
    await tree.getByRole("searchbox").fill("");
    await page
      .locator(".design-sheet > .design-node > .node-heading .node-select")
      .click();
    await properties
      .getByRole("combobox", { name: "Layout type", exact: true })
      .click();
    await page
      .getByRole("listbox")
      .getByRole("option", { name: "Horizontal Layout", exact: true })
      .click();
    await page
      .locator(".design-sheet > .design-node > .node-heading")
      .getByText("Horizontal Layout", { exact: true })
      .waitFor();
    assert.equal(await page.locator(".sample-select").count(), 1);
    await page
      .locator(
        '[data-schema-pointer="#/properties/quantity"] > .schema-tree-row',
      )
      .getByRole("button", { name: "Delete quantity", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Delete", exact: true })
      .click();
    await page.locator(".sample-select").waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await page.locator(".sample-select").waitFor();
    await page.locator(".sample-select").click();
    await properties
      .getByRole("button", { name: "Advanced", exact: true })
      .click();
    const examples = properties.locator('[data-slot="field"]').filter({
      has: page.getByRole("textbox", { name: "Examples", exact: true }),
    });
    await examples.getByRole("textbox").fill("{}");
    await examples
      .getByRole("button", { name: "Apply value", exact: true })
      .click();
    await examples.getByRole("alert").waitFor();
    await examples.getByRole("textbox").fill("[12]");
    await examples
      .getByRole("button", { name: "Apply value", exact: true })
      .click();
    await examples.getByRole("alert").waitFor({ state: "hidden" });
    await properties
      .getByRole("button", { name: "Advanced", exact: true })
      .click();
    await page.locator("#mode").selectOption("dark");
    await page.locator("#editor-locale").selectOption("bg");
    await page
      .getByRole("complementary", { name: "Свойства", exact: true })
      .getByRole("button", { name: "Поле", exact: true })
      .waitFor();
    await page
      .getByText("Обяснете предназначението на полето и как да се попълни.")
      .waitFor();
    await page.locator("#editor-locale").selectOption("en");
    assert.deepEqual(errors, []);
    await page.screenshot({
      path: `/tmp/editor-improvements-${integration}.png`,
    });
    await page.close();
    console.log(
      `Passed ${integration}: palette drag, filtering, inline rename, type/default edits, layout conversion and cascading deletion/undo.`,
    );
  }
} finally {
  await browser.close();
}
