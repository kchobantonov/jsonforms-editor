import type { Browser, BrowserContextOptions, Locator, Page } from "playwright";
import type {} from "./browser-types.ts";

type EditorPageSettings = {
  onPage?: (page: Page) => void;
  trace?: boolean;
  stackErrors?: boolean;
  waitForHeading?: boolean;
  beforeGoto?: (page: Page) => void;
};

export async function openEditor(
  browser: Browser,
  integration: string | undefined,
  options: BrowserContextOptions,
  settings: EditorPageSettings = {},
) {
  const page = await browser.newPage(options);
  settings.onPage?.(page);
  if (settings.trace)
    await page.context().tracing.start({ screenshots: true, snapshots: true });
  const errors = collectPageErrors(page, settings);
  settings.beforeGoto?.(page);
  await navigateEditor(page, integration, settings);
  return { page, errors };
}

export function openDesignEditor(
  browser: Browser,
  integration: string,
  settings: EditorPageSettings = {},
) {
  return openEditor(
    browser,
    integration,
    { viewport: { width: 1600, height: 1100 } },
    { waitForHeading: true, ...settings },
  );
}

function collectPageErrors(page: Page, settings: { stackErrors?: boolean }) {
  const errors: string[] = [];
  page.on("pageerror", (error) =>
    errors.push(
      settings.stackErrors ? error.stack || error.message : error.message,
    ),
  );
  return errors;
}

async function navigateEditor(
  page: Page,
  integration: string | undefined,
  settings: { waitForHeading?: boolean },
) {
  await page.goto(process.env.EDITOR_DEMO_URL ?? "http://127.0.0.1:4178");
  if (settings.waitForHeading)
    await page
      .getByRole("heading", { name: "Form Definition", exact: true })
      .waitFor();
  if (integration !== undefined)
    await page.locator("#integration").selectOption(integration);
}

export async function trackChanges(page: Page) {
  await page.evaluate(() => {
    window.changes = [];
    document
      .querySelector("#editor-host")!
      .addEventListener("document-change", (event) =>
        window.changes.push(
          (event as CustomEvent<(typeof window.changes)[number]>).detail,
        ),
      );
  });
}

export async function selectOptions(page: Page, ...names: string[]) {
  for (const name of names)
    await page
      .getByRole("listbox")
      .getByRole("option", { name, exact: true })
      .click();
  await page.keyboard.press("Escape");
}

export async function ensureExpanded(container: Locator, name: string) {
  const button = container.getByRole("button", { name, exact: true });
  if ((await button.getAttribute("aria-expanded")) !== "true")
    await button.click();
}

export async function resetDesignerScroll(page: Page) {
  await page.locator(".designer-pane").evaluate((element) => {
    element.scrollTop = 0;
  });
  await page.evaluate(() => window.scrollTo(0, 0));
}

export async function beginPointerDrag(
  page: Page,
  box: { x: number; y: number; width: number; height: number },
) {
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 12, box.y + box.height / 2, {
    steps: 5,
  });
  await page.waitForTimeout(150);
}

/** The full-size clipboard fixture used by the schema and inspector tests. */
export function openClipboardEditor(browser: Browser, integration: string) {
  return openEditor(browser, integration, {
    viewport: { width: 1800, height: 1100 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
}

export function requestedIntegrations() {
  return process.env.EDITOR_INTEGRATION
    ? [process.env.EDITOR_INTEGRATION]
    : ["native", "webcomponent"];
}

/** Apply the clipboard contents and return from JSON Model to the visual workspace. */
export async function applyPastedModel(page: Page, source: Locator) {
  await page.keyboard.press("ControlOrMeta+V");
  await source.getByRole("button", { name: "Apply", exact: true }).click();
  await page.getByRole("button", { name: "JSON Model", exact: true }).click();
}
