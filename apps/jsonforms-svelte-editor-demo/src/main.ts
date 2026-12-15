import DemoToolbar from "./DemoToolbar.svelte";
import { mount, unmount, flushSync } from "svelte";
import NativeHost from "./NativeHost.svelte";
import type { InitialForm } from "@chobantonov/jsonforms-svelte-editor";
import type { EditorElement } from "@chobantonov/jsonforms-svelte-editor-webcomponent";
import "./style.css";
import { examples as specExamples } from "@chobantonov/jsonforms-extended-spec/examples";
import { getExamples } from "@jsonforms/examples";

const examples = new Map<string, InitialForm>();
const exampleGroups: {
  label: string;
  options: { id: string; label: string }[];
}[] = [];
function addExampleGroup(
  label: string,
  entries: { id: string; label: string; form: unknown }[],
) {
  const options = entries.map(({ id, label, form }) => {
    // Keep the portable assets, including registry match rules, without host functions.
    examples.set(id, JSON.parse(JSON.stringify(form)) as InitialForm);
    return { id, label };
  });
  exampleGroups.push({ label, options });
}
addExampleGroup(
  "Eclipse JSON Forms",
  getExamples()
    .filter(({ schema, uischema }) => schema !== undefined && uischema)
    .map(({ name, schema, uischema, data }) => ({
      id: name,
      label: name,
      form: { schema, uischema, data },
    })),
);
addExampleGroup(
  "JSON Forms Extended Spec",
  specExamples
    .filter(({ schema, uischema }) => schema !== undefined && uischema)
    .map(
      ({
        id,
        title,
        schema,
        uischema,
        uischemas,
        data,
        config,
        translations,
      }) => ({
        id: `spec-${id}`,
        label: title,
        form: { schema, uischema, uischemas, data, config, translations },
      }),
    ),
);
// Regression fixtures are excluded from normal production builds.
if (import.meta.env.MODE === "test") {
  const { regressionExamples } = await import("../tests/fixtures");
  addExampleGroup(
    "Regression fixtures",
    Array.from(regressionExamples, ([id, form]) => ({ id, label: id, form })),
  );
}
await import(
  /* @vite-ignore */ new URL(
    `${import.meta.env.BASE_URL}editor/jsonforms-svelte-editor.js`,
    document.baseURI,
  ).href
);
await customElements.whenDefined("jsonforms-svelte-editor");
const preferencesKey = "jsonforms-editor-demo:preferences";
let saved: { mode?: unknown; locale?: unknown } | null = null;
try {
  saved = JSON.parse(localStorage.getItem(preferencesKey) ?? "null");
} catch {
  // The demo can run with storage blocked or with invalid saved preferences.
}
let editorMode: EditorElement["editorMode"] =
  saved?.mode === "light" || saved?.mode === "dark" ? saved.mode : "system";
let editorLocale = saved?.locale === "bg" ? "bg" : "en";
function savePreferences() {
  try {
    localStorage.setItem(
      preferencesKey,
      JSON.stringify({ mode: editorMode, locale: editorLocale }),
    );
  } catch {
    // The current selection still applies when storage is unavailable.
  }
}
const toolbar = flushSync(() =>
  mount(DemoToolbar, {
    target: document.querySelector("#demo-toolbar")!,
    props: {
      exampleGroups,
      initialMode: editorMode,
      initialLocale: editorLocale,
    },
  }),
);
const select = document.querySelector<HTMLSelectElement>("#example")!;
let dirty = false;
let draft = false;
let current = "new";
let editor: EditorElement | undefined;
let native:
  | {
      setLocales: (ui: string) => void;
      setMode: (mode: "light" | "dark" | "system") => void;
      undo: () => void;
      redo: () => void;
    }
  | undefined;
const integration = document.querySelector<HTMLSelectElement>("#integration")!;
function load(name: string) {
  toolbar.setHistory({ canUndo: false, canRedo: false });
  const selectedForm = examples.get(name);
  const initialForm = selectedForm && structuredClone(selectedForm);
  const documentId = name === "new" ? "New form" : name;
  if (native) {
    void unmount(native);
    native = undefined;
  }
  const host = document.querySelector("#editor-host")!;
  host.replaceChildren();
  if (integration.value === "native") {
    editor = undefined;
    native = mount(NativeHost, {
      target: host,
      props: {
        documentId,
        ...(initialForm ? { initialForm } : {}),
        editorMode,
        onchange: (document, revision) => {
          dirty = true;
          host.dispatchEvent(
            new CustomEvent("document-change", {
              detail: {
                documentId,
                document,
                revision,
              },
              bubbles: true,
            }),
          );
        },
        editorLocale,

        onhistory: (state) => toolbar.setHistory(state),
        ondraft: (value) => {
          draft = value;
        },
      },
    });
  } else {
    editor = document.createElement("jsonforms-svelte-editor");
    editor.editorLocale = editorLocale;

    editor.documentId = documentId;
    if (initialForm) editor.initialForm = initialForm;
    editor.editorMode = editorMode;
    editor.addEventListener("history-change", (event) =>
      toolbar.setHistory((event as CustomEvent).detail),
    );
    editor.addEventListener("document-change", () => (dirty = true));
    editor.addEventListener(
      "draft-change",
      (event) => (draft = (event as CustomEvent).detail.dirty),
    );
    document.querySelector("#editor-host")!.replaceChildren(editor);
  }
  dirty = false;
  draft = false;
  current = name;
  select.value = name;
}
load("new");
let pending = false;
async function requestLoad(name: string, nextIntegration = currentIntegration) {
  if (pending) return;
  pending = true;
  try {
    if (
      (dirty || draft) &&
      !(await toolbar.confirmDiscard(
        name === "new"
          ? "Your edits will be discarded and a blank form will open."
          : "Your edits will be discarded before switching forms or integration.",
      ))
    )
      return;
    integration.value = nextIntegration;
    currentIntegration = nextIntegration;
    load(name);
  } finally {
    integration.value = currentIntegration;
    select.value = current;
    pending = false;
  }
}
document.querySelector("#new-form")!.addEventListener("click", () => {
  void requestLoad("new");
});
select.addEventListener("change", () => {
  const name = select.value;
  select.value = current;
  void requestLoad(name);
});
document
  .querySelector<HTMLSelectElement>("#mode")!
  .addEventListener("change", (event) => {
    editorMode = (event.target as HTMLSelectElement)
      .value as EditorElement["editorMode"];
    savePreferences();
    if (editor) editor.editorMode = editorMode;
    else native?.setMode(editorMode);
  });
window.addEventListener("beforeunload", (event) => {
  if (dirty || draft) {
    event.preventDefault();
    event.returnValue = "";
  }
});

let currentIntegration = integration.value;
integration.addEventListener("change", () => {
  const next = integration.value;
  integration.value = currentIntegration;
  void requestLoad(current, next);
});

document
  .querySelector("#undo")!
  .addEventListener("click", () => (editor ?? native)?.undo());
document
  .querySelector("#redo")!
  .addEventListener("click", () => (editor ?? native)?.redo());

document
  .querySelector<HTMLSelectElement>("#editor-locale")!
  .addEventListener("change", (event) => {
    editorLocale = (event.target as HTMLSelectElement).value;
    savePreferences();
    if (editor) editor.editorLocale = editorLocale;
    else native?.setLocales(editorLocale);
  });
