# Editor demo

A Vite + TypeScript browser host for `@chobantonov/jsonforms-svelte-editor`. Native Svelte is the default integration. The Integration selector switches between the native Svelte editor and the separate web-component wrapper.

Appearance and Editor language are saved in the browser and restored on reload for both integrations. The first visit defaults to System appearance and English.

Run `pnpm editor:demo:dev` from the repository root. The default is **New form (blank)**, with no `initialForm` supplied to the editor. The **Example** selector groups forms from **Eclipse JSON Forms** and **JSON Forms Extended Spec**. Use **New form** to start again, or select an example to inspect and edit its model. The demo asks before discarding committed edits or pending source drafts.

Select a layout, then click a palette element or drag a field into a drop target. Select a control to edit its label, multiline setting, or required status. Use Model to open Monaco and Apply/Revert source changes. Preview toggles the actual runtime form. Examples with unsupported/executable extensions show explicit limitations.

`src/main.ts` owns resource assembly and passes the initial model into a fresh native component or custom element. The editor itself has no file/network/database loading logic. The distribution is served intact under `editor/`, including renderer and Monaco assets.

Production: `pnpm editor:demo:build`, then `pnpm editor:demo:preview`.

Browser regression: run `pnpm build:test`, serve the resulting demo on port 4178, then run `pnpm --filter jsonforms-svelte-editor-demo test:browser`. Override `EDITOR_DEMO_URL` if necessary. The test uses Chromium through Playwright.

The demo maps `@jsonforms-svelte-shadcn-ui` to the editor wrapper’s `src/components/ui`. Native inspector renderers and editor controls share that mapping. An application may map the alias to its own shadcn sources instead; include the same sources in Tailwind scanning.

The source selector is a themed shadcn Select. The schema panel is an expandable tree with keyboard navigation and whole-object/array drag sources; array-item detail authoring remains planned.

Form language is selected in the Form preview header when the form supplies
translation catalogs. Available locale codes come from that form, not a fixed
list in the demo toolbar.

The Schema tree now offers Add, Rename and Delete dialogs. Use **Add definition**
on the root to create a reusable schema; select that definition when adding a
property. Add an array with object items, expand `items`, and add child properties.
Referenced schemas must have their bindings removed before deletion. Changes are
undoable and appear in JSON Model.

The **JSON Forms Extended Spec** group includes **Presentation elements** for
labels, separators, spacers, and images, and **Choice controls** for selection
renderers.

Select an example and switch to Validate to compare the canvas with live rendering.

The Pages shell links to the editor at `./editor/`. `pnpm build:pages` builds the
editor packages and demo, then copies the demo's `dist` directory into the shell
artifact. Relative asset paths support hosting the shell under a nested URL.
