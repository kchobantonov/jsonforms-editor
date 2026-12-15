import { openEditor, selectOptions } from "./editor-page.ts";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { selectSource } from "./source-selection.ts";
const browser = await chromium.launch();
try {
  for (const integration of ["webcomponent", "native"]) {
    const { page, errors } = await openEditor(browser, integration, {
      viewport: { width: 1900, height: 1200 },
      permissions: ["clipboard-read", "clipboard-write"],
      colorScheme: "dark",
    });
    await page.getByRole("radio", { name: "Validate", exact: true }).click();
    assert.equal(
      await page.getByLabel("Form language", { exact: true }).count(),
      0,
      "no selector for an untranslated blank form",
    );
    await page.locator("#example").selectOption("main");
    const design = page.getByRole("radio", { name: "Design", exact: true });
    const validate = page.getByRole("radio", { name: "Validate", exact: true });
    await design.click();
    assert.equal(
      await design.getAttribute("aria-checked"),
      "true",
      "active preset cannot be deselected",
    );
    await validate.click();
    assert.equal(await validate.getAttribute("aria-checked"), "true");
    assert.equal(await design.getAttribute("aria-checked"), "false");
    const json = page.getByRole("button", { name: "JSON Model", exact: true });
    await json.click();
    assert.equal(await json.getAttribute("aria-pressed"), "true");
    await json.click();
    assert.equal(await json.getAttribute("aria-pressed"), "false");
    await page
      .getByRole("region", { name: "Form Preview", exact: true })
      .waitFor();
    await design.click();
    const firstName = page.getByRole("button", {
      name: "Select #/properties/firstName",
      exact: true,
    });
    await firstName.click();
    const inspector = page.getByRole("complementary", { name: "Properties" });
    const manage = page.getByRole("button", {
      name: "Manage form languages",
      exact: true,
    });
    const dialog = page.getByRole("dialog", { name: "Manage form languages" });
    async function undoFromDialog() {
      await dialog.getByRole("button", { name: "Close", exact: true }).click();
      await page.getByRole("button", { name: "Undo", exact: true }).click();
      await firstName.click();
    }
    await manage.click();
    await dialog
      .getByRole("button", { name: "Remove language: en", exact: true })
      .waitFor();
    await dialog
      .getByRole("button", { name: "Remove language: bg", exact: true })
      .waitFor();
    const generate = dialog.getByRole("button", {
      name: "Add missing English translations",
      exact: true,
    });
    const generated = dialog.getByRole("textbox", {
      name: "group-address-for-shipping-t-shirt.label · en",
      exact: true,
    });
    await generate.click();
    assert.equal(await generated.inputValue(), "Address for Shipping T-Shirt");
    await generate.click();
    assert.equal(
      await dialog.getByRole("status").textContent(),
      "No missing translation keys or English text to add.",
    );
    await undoFromDialog();
    await manage.click();
    assert.equal(
      await generated.count(),
      0,
      "one undo removes the generated entries",
    );
    const extraLocales = ["fr", "de", "es", "it", "pt", "nl", "sv", "pl"];
    for (const locale of extraLocales) {
      await dialog.getByLabel("Language code", { exact: true }).fill(locale);
      await dialog
        .getByRole("button", { name: "Add language", exact: true })
        .click();
      await dialog
        .getByRole("button", {
          name: `Remove language: ${locale}`,
          exact: true,
        })
        .waitFor();
    }
    await dialog.getByRole("button", { name: "Close", exact: true }).click();

    const translations = inspector.getByRole("button", {
      name: "Translations",
      exact: true,
    });
    const frameStyle = (name: string) =>
      inspector.getByRole("group", { name, exact: true }).evaluate((frame) => {
        const { borderTopWidth, borderRadius, boxShadow } =
          getComputedStyle(frame);
        return { borderTopWidth, borderRadius, boxShadow };
      });
    assert.deepEqual(
      await frameStyle("Translations"),
      await frameStyle("Rules"),
    );
    assert.equal(await translations.getAttribute("aria-expanded"), "false");
    await translations.click();
    const key = inspector.getByRole("textbox", {
      name: "Translation key",
      exact: true,
    });
    await key.fill("custom.firstName");
    await key.press("Tab");
    const label = inspector.getByRole("textbox", {
      name: "Translated label/text",
      exact: true,
    });
    const tab = (locale: string) =>
      inspector.getByRole("tab", { name: locale, exact: true });
    await tab("en").click();
    assert.equal(await label.count(), 1);
    await label.fill("Given name");
    await label.press("Tab");
    await page
      .locator(".runtime-sample")
      .getByText("Given name", { exact: true })
      .waitFor();
    await tab("bg").click();
    assert.equal(await label.inputValue(), "");
    await label.fill("Име");
    await label.press("Tab");
    const clearLabel = inspector
      .locator(".editor-dialog-field")
      .filter({
        has: page.getByRole("textbox", {
          name: "Translated label/text",
          exact: true,
        }),
      })
      .getByRole("button", { name: "Clear value", exact: true });
    await label.hover();
    await clearLabel.click();
    assert.equal(await label.inputValue(), "");
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await firstName.click();
    await translations.click();
    await tab("bg").click();
    assert.equal(await label.inputValue(), "Име");

    await manage.click();
    const filter = dialog.getByRole("textbox", {
      name: "Filter translation keys",
    });
    await filter.fill("custom.firstname");
    const table = dialog.getByRole("table", { name: "Translations" });
    assert.equal(await table.getByRole("row").count(), 3);
    const cell = (locale: string) =>
      table.getByRole("textbox", {
        name: `custom.firstName.label · ${locale}`,
        exact: true,
      });
    assert.equal(await cell("en").inputValue(), "Given name");
    assert.equal(await cell("bg").inputValue(), "Име");
    const headers = table.getByRole("columnheader");
    assert.deepEqual(await headers.allTextContents(), [
      "Translation key",
      "en",
      "bg",
    ]);
    const base = dialog.getByRole("combobox", { name: "Base language" });
    async function selectBase(locale: string) {
      await base.click();
      await page.getByRole("option", { name: locale, exact: true }).click();
    }
    await selectBase("bg");
    assert.deepEqual(await headers.allTextContents(), [
      "Translation key",
      "bg",
      "en",
    ]);
    await selectBase("en");
    const targets = dialog.getByRole("combobox", { name: "Target languages" });
    await targets.click();
    await selectOptions(page, ...extraLocales);
    assert.equal(await headers.count(), 11);
    const scrollRegion = dialog.getByRole("region", {
      name: "Translation table",
    });
    const before = (await dialog.boundingBox())!;
    const scrollBox = (await scrollRegion.boundingBox())!;
    assert.ok(scrollBox.x + scrollBox.width <= before.x + before.width);
    assert.ok(
      await scrollRegion.evaluate(
        (element) => element.scrollWidth > element.clientWidth,
      ),
    );
    await dialog.getByRole("button", { name: "Maximize dialog" }).click();
    const maximized = (await dialog.boundingBox())!;
    assert.ok(
      maximized.width > before.width && maximized.height > before.height,
    );
    assert.ok(maximized.x >= 0 && maximized.x + maximized.width <= 1900);
    await dialog.getByRole("button", { name: "Restore dialog size" }).click();
    assert.equal((await dialog.boundingBox())!.width, before.width);
    assert.equal(await headers.count(), 11);
    await page.setViewportSize({ width: 720, height: 650 });
    // Wait for the dialog's width transition after the viewport changes.
    await page.waitForFunction(
      (element) => {
        const { left, right } = element.getBoundingClientRect();
        return left > 0 && right < window.innerWidth;
      },
      await dialog.elementHandle(),
    );
    const narrow = (await dialog.boundingBox())!;
    const narrowTable = (await scrollRegion.boundingBox())!;
    assert.ok(narrowTable.x + narrowTable.width <= narrow.x + narrow.width);
    await page.setViewportSize({ width: 1900, height: 1200 });
    await cell("fr").fill("Prénom");
    await cell("fr").press("Tab");
    await dialog
      .getByRole("button", { name: "Remove language: fr", exact: true })
      .click();
    await dialog
      .getByRole("button", { name: "Remove language", exact: true })
      .click();
    await cell("fr").waitFor({ state: "detached" });
    await undoFromDialog();
    await translations.click();
    await tab("fr").click();
    assert.equal(await label.inputValue(), "Prénom");
    await tab("en").click();
    assert.equal(await label.inputValue(), "Given name");
    await validate.click();
    await page.getByLabel("Form language", { exact: true }).click();
    await page
      .getByRole("listbox")
      .getByRole("option", { name: "fr", exact: true })
      .waitFor();
    await page
      .getByRole("listbox")
      .getByRole("option", { name: "bg", exact: true })
      .click();
    await page
      .locator(".runtime-sample")
      .getByText("Име", { exact: true })
      .waitFor();
    await json.click();
    const source = page.locator(".model-source");
    await source.locator(".monaco-editor").waitFor();
    await selectSource(page, "translations");
    // Monaco virtualizes its lines; copy the whole document to verify all locales.
    await source
      .locator(".monaco-editor")
      .click({ position: { x: 100, y: 30 } });
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.press("ControlOrMeta+C");
    const text = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(text, /custom/, "translation prefix is present in model JSON");
    const apply = source.getByRole("button", { name: "Apply", exact: true });
    const editorBox = (await source.locator(".monaco-editor").boundingBox())!;
    assert.ok(
      (await apply.boundingBox())!.y < editorBox.y,
      "source actions are above Monaco",
    );
    await source
      .locator(".monaco-editor")
      .click({ position: { x: 100, y: 30 } });
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("{");
    await apply.hover();
    await page
      .locator('[data-slot="tooltip-content"]')
      .filter({ hasText: "Apply" })
      .waitFor();
    await page.locator("#editor-locale").selectOption("bg");
    await page.getByRole("button", { name: "Отмяна", exact: true }).click();
    await page.getByRole("button", { name: "JSON модел", exact: true }).click();
    await page
      .getByRole("heading", { name: "Дефиниция на формуляра", exact: true })
      .waitFor();
    await page
      .getByRole("button", {
        name: "Управление на езиците на формуляра",
        exact: true,
      })
      .click();
    await page.getByRole("table", { name: "Преводи", exact: true }).waitFor();
    await page
      .getByRole("combobox", { name: "Основен език", exact: true })
      .waitFor();
    await page
      .getByRole("combobox", { name: "Целеви езици", exact: true })
      .waitFor();
    await page
      .getByRole("button", { name: "Разгъване на прозореца", exact: true })
      .waitFor();
    await page
      .getByRole("button", {
        name: "Добавяне на липсващи преводи на английски",
        exact: true,
      })
      .waitFor();
    await page.getByRole("button", { name: "Затваряне", exact: true }).click();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      `Passed ${integration}: exclusive toggles, JSON return, source icon tooltips, UI locale and authored translations.`,
    );
  }
} finally {
  await browser.close();
}
