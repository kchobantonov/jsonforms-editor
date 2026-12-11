import assert from "node:assert/strict";
import { chromium, type Locator } from "playwright";
import {
  openDesignEditor,
  requestedIntegrations,
  selectOptions,
} from "./editor-page.ts";

async function assertMixedRow(host: Locator, picker: Locator) {
  const input = host.locator('[data-slot="input"]').first();
  await picker.waitFor();
  await input.waitFor();
  const selectorBox = (await picker.boundingBox())!;
  const inputBox = (await input.boundingBox())!;
  assert.ok(
    Math.abs(selectorBox.y - inputBox.y) <= 1,
    `the picker (${selectorBox.y}) and value (${inputBox.y}) start on the same line`,
  );
  assert.ok(
    selectorBox.x + selectorBox.width < inputBox.x,
    "the picker and value input have a gap between them",
  );
}

const browser = await chromium.launch();
try {
  for (const integration of requestedIntegrations()) {
    const { page, errors } = await openDesignEditor(browser, integration);
    await page.locator("#example").selectOption("additional-errors");
    const field = page.getByRole("button", {
      name: "Select #/properties/personalData/properties/age",
      exact: true,
    });
    await field.click();
    await page
      .getByRole("complementary", { name: "Properties" })
      .getByRole("combobox", { name: "Type", exact: true })
      .click();
    await selectOptions(page, "boolean");
    const selector = '[id$="-input-selector"]';
    await assertMixedRow(field, field.locator(selector));
    await page
      .getByRole("button", { name: "Form Preview", exact: true })
      .click();
    const preview = page.locator(".full-preview-workspace");
    const picker = preview.locator(selector);
    const pickerRow = preview
      .locator(".flex.flex-row")
      .filter({ has: page.locator(selector) })
      .last();
    await assertMixedRow(pickerRow, picker);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      `Passed ${integration}: mixed field alignment in canvas and preview.`,
    );
  }
} finally {
  await browser.close();
}
