# @chobantonov/jsonforms-svelte-editor-webcomponent

## 0.2.0

### Minor Changes

- 31fa9f7: Edit an element's translations one locale tab at a time. Manage form languages and edit translations across the form in a searchable table with configurable base and target languages in a dialog that can be maximized. Generate missing translation keys and seed English text for authored form components in one undoable edit.

  Use the same JSON Forms group card for Translations as for the other Properties sections.

### Patch Changes

- 31fa9f7: Align the type picker and value input in inline mixed fields on the canvas and in form preview.
- 9103268: Refresh compatible runtime and bundled UI dependencies while preserving the existing host integration and TypeScript 6 toolchain.

  Align Svelte with the renderer workspace at 5.54.1, retaining optional snippet parameter support and the verified palette action/DOM update timing.

- 9103268: Declare the native editor host Svelte and Tailwind requirements and classify bundled web component UI dependencies as development dependencies. Preserve the native editor dependency required by the web component public types.
- d2353ad: Publish the Svelte form editor and standalone web component with schema editing, drag-and-drop layout, live preview, and internationalized properties.
- 8b4daaa: Show an accessible Clear value button on hover or focus for populated JSON values, schema type choices, and translation fields in Properties. Clearing a value can be undone.
- 14e0c0e: Render the Properties panel through JSON Forms, including selection details and the placement selector. Bind rule and translation edits to the inspector's form data and apply them through the editor's undoable commands.
- 9103268: Upgrade JSON Forms Svelte, shadcn renderers and the bundled renderer web component to 2.1.0 with their matching runtime peers. Use the shared portable layout sizing contract and write horizontal child widths as `options.layout.span`.

  Align Spacer size and ImageView source/alternative text editing with the 2.0 top-level fields, and include the additional synchronized shadcn primitives required by the native inspector.

  Match the native Svelte peer range to the renderer’s supported `^5.49.2 <5.58.1` range.

- Updated dependencies [31fa9f7]
- Updated dependencies [9103268]
- Updated dependencies [9103268]
- Updated dependencies [9103268]
- Updated dependencies [d2353ad]
- Updated dependencies [8b4daaa]
- Updated dependencies [e76f7b6]
- Updated dependencies [9103268]
- Updated dependencies [14e0c0e]
- Updated dependencies [31fa9f7]
- Updated dependencies [9103268]
- Updated dependencies [e76f7b6]
  - @chobantonov/jsonforms-svelte-editor@0.2.0
