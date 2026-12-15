import { openEditor } from "./editor-page.ts";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { examples as specExamples } from "@chobantonov/jsonforms-extended-spec/examples";
import { getExamples } from "@jsonforms/examples";

const expectedOptions = [
  { options: ["new"] },
  {
    label: "Eclipse JSON Forms",
    options: getExamples()
      .filter(({ schema, uischema }) => schema !== undefined && uischema)
      .map(({ name }) => name)
      .sort(),
  },
  {
    label: "JSON Forms Extended Spec",
    options: specExamples
      .filter(({ schema, uischema }) => schema !== undefined && uischema)
      .map(({ id }) => `spec-${id}`)
      .sort(),
  },
];
const browser = await chromium.launch();
try {
  for (const integration of ["native", "webcomponent"]) {
    const { page, errors } = await openEditor(browser, integration, {
      viewport: { width: 1500, height: 1100 },
    });
    const picker = page.getByLabel("Example", { exact: true });
    const actualOptions = await picker
      .locator(":scope > *")
      .evaluateAll((items) =>
        items.map((item) =>
          item instanceof HTMLOptGroupElement
            ? {
                label: item.label,
                options: Array.from(
                  item.querySelectorAll("option"),
                  (option) => option.value,
                ).sort(),
              }
            : { options: [(item as HTMLOptionElement).value] },
        ),
      );
    assert.deepEqual(
      actualOptions,
      expectedOptions,
      `${integration}: production picker contains the blank form and both published example catalogs`,
    );
    await picker.selectOption("person");
    await page
      .getByRole("heading", { name: "Form Definition", exact: true })
      .waitFor();
    await page.getByRole("radio", { name: "Validate", exact: true }).click();
    const form = page
      .getByRole("region", { name: "Form Preview", exact: true })
      .locator("jsonforms-svelte-shadcn");
    await form.waitFor();
    await form.locator("input").first().waitFor({ state: "visible" });
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
console.log("Published-package native and web-component consumer smoke passed");
