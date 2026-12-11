# Renderer 2.0 integration

The editor consumes JSON Forms Svelte, renderer-common, shadcn renderers and the
renderer web component at 2.1.0. Native inspector dependencies use the matching
Lucide 1, Tailwind Variants 4 and Bits UI peers; the catalog also aligns the
renderer’s automatically installed Day.js and Maska peers.

The demo excludes `@chobantonov/jsonforms-svelte-shadcn` from development dependency
prebundling. With Vite+ 1.8.0, Svelte plugin 7.3.2 and Svelte 5.54.1, prebundling
tries to parse the renderer's `theme.css` as JavaScript and compiles the aliased
stepper `.svelte.ts` module before stripping TypeScript. The normal Vite transform
pipeline handles both. The renderer's CommonJS AJV peer still needs explicit
optimizer inclusion through the native editor's dependency chain.

Executable startup regression: `pnpm run test:dev` builds the editor packages,
starts a development server with an empty temporary optimizer cache, and loads
both native and web component integrations in Chromium. Production preview tests
do not exercise dependency prebundling.

Renderer 2.0 replaces `horizontalLayoutWidths` with the portable layout sizing
contract exported by renderer-common. The canvas uses that contract for horizontal
container settings and child sizes, including gaps, wrapping, fixed widths,
weights, spans and constraints. Authoring keeps rule-hidden children visible.
Dynamic layout expressions and the full extended vocabulary are separate
editor authoring work; upgrading the runtime does not claim visual coverage of
all renderer features.

The Columns inspector and resize handles write `options.layout.span` and use the
parent’s `gridColumns` (or form config defaults, then 16). Auto removes only span;
other layout and vendor properties survive. Fixed-width and weighted children
retain their source-authored sizing and do not show span resize handles.
Legacy `options.columns` is preserved as an unknown extension and is not silently
converted or interpreted as a portable span. Existing forms relying on it must
explicitly move their width to `options.layout.span` to affect the 2.0 preview.

Executable regression coverage: `packages/jsonforms-svelte-editor/tests/horizontal.test.ts`
checks span editing, parent grid limits and preservation; the demo’s
`tests/horizontal-sizing.ts` exercises pointer/keyboard resizing, cancellation,
undo/redo, the inspector, source editing and actual runtime preview in native
and web component integrations. Test presence alone does not assert a passing run.

The additional Command and Input OTP primitives are synchronized from
shadcn-svelte revision `7da90a37d6d55912dac175b6eac988e6830f0136`, nova style,
using `shadcn:sync --components command,input-otp`. The sync tool resolves the
registry's icon placeholders to Lucide imports. Tags Input and Stepper use the
renderer workspace's established shadcn-svelte-extras sync workflow, pinned to
`b18b6301951a519aea96ac791a881c547cea44be`, with the same explicit accessibility
and conditional-step lifecycle adapters. Their MIT notices ship with the package.
Use `shadcn-extras:check --component tags-input` or `--component stepper` to audit
those sources independently of the main registry.

Stepper imports Runed and Svelte Toolbelt from the synchronized UI tree. These
are actual runtime dependencies of the bundle; their Fallow dependency exceptions
follow the existing policy for imports in excluded synchronized sources.

Tailwind Variants 4 reads `process.env.NODE_ENV`. Production web component builds
replace that expression so the standalone browser bundle does not require a Node
`process` global. Native application builds retain their own environment handling.
Node unit tests inline the renderer packages through Vite so their extensionless
Svelte helper imports receive the same resolution as application builds.

Spacer editing writes top-level `size`; ImageView editing writes top-level `src`
and `alt`. Legacy option-bag versions of those fields remain preserved but are
not the renderer 2.0 authoring contract. The inspector continues to label the
numeric spacer size as Height (px). Bits UI select triggers now expose the
combobox role; browser regression selectors follow that accessible role.

The renderer’s default image URL policy rejects inline data URLs. The presentation
browser fixture uses a routed relative GIF instead of changing the form’s policy.
Tailwind scans renderer-common alongside the shadcn renderer distribution so
shared inspector presentation classes are included in both editor integrations.
Browser clipboard regressions use ControlOrMeta for cross-platform execution.

## Verification — 2026-12-09

Executed 41 unit tests and 35 release-tooling tests. Native and web component
browser workflows passed across the initial run and focused reruns: blank/new
forms, node actions, workspace drag/drop, smoke, Monaco, panels, inspector,
translations, schema selection, presentation/choices, schema editing, scrolling,
schema-only types, rules, sizing and editor improvements. This was not one
uninterrupted passing browser-suite invocation; the reruns followed the contract
and platform corrections described above.

Editor/demo and VS Code builds, workspace type checks, repository lint/format
checks and both Fallow checks passed. Four existing lint warnings and the existing
Svelte props/custom-element warnings remain; builds also report Tailwind source-map
and bundle-size warnings. Pinned Command/Input OTP and Extras audits matched.

The installed renderer's inline mixed control puts its label in the type picker
column, so the delegated value input can start above the picker. The editor's
runtime stylesheet gives the picker and value a shared row beneath the label.
This applies inside the renderer's shadow root on both the canvas and in Form
Preview. Boolean and structured mixed controls retain their renderer layouts.
The executable `tests/mixed-layout.ts` regression changes the Age field to a
union and checks both layouts in both editor integrations.

The demo explicitly registers its aliased shadcn sources and the catalog-pinned
renderer sources with Tailwind. The native package stylesheet's workspace paths
do not reach these folders when pnpm installs a tarball. The packed browser
theme test checks source-menu contrast for both editor integrations.
