# Development checks

The workspace uses Vite+ for task running, Vite builds, unit tests, linting, and
formatting. Use Node 22.22+ within Node 22 and the pinned pnpm version; CI reads
`.node-version`. Install the global [Vite+ CLI](https://viteplus.dev/guide/), or
use `pnpm install` and run project-local commands through `pnpm run` / `pnpm exec vp`.

| Command                                      | Purpose                                                 |
| -------------------------------------------- | ------------------------------------------------------- |
| `vp install --frozen-lockfile`               | Install the pinned workspace with the global CLI.       |
| `pnpm run check`                             | Run Vite+ checks, Svelte checks, and TypeScript checks. |
| `pnpm run lint`                              | Lint packages, applications, and tooling with Oxlint.   |
| `pnpm run check-format`                      | Check formatting with Oxfmt, including Svelte.          |
| `pnpm run format`                            | Apply formatting.                                       |
| `pnpm run typecheck`                         | Run Svelte, extension, and browser test type checks.    |
| `pnpm run test`                              | Run editor unit tests with `vite-plus/test`.            |
| `pnpm run test-cov`                          | Run editor unit tests and generate source coverage.     |
| `pnpm run build`                             | Build the native editor, web component, and demo.       |
| `pnpm run vscode:build`                      | Build the editor packages and VS Code extension.        |
| `pnpm run test:release`                      | Verify Changesets policy and release manifests.         |
| `pnpm run release:pack`                      | Build and validate release tarballs without publishing. |
| `pnpm run test:packed:editor`                | Test the isolated packed editor consumer in Chromium.   |
| `pnpm exec fallow dead-code`                 | Inspect unused code, imports, and dependencies.         |
| `pnpm exec fallow dupes`                     | Inspect duplicate code.                                 |
| `pnpm run fallow:report`                     | Write a JSON inventory to `.fallow/report.json`.        |
| `pnpm run fallow:audit --base origin/master` | Check findings introduced since the base.               |

Svelte packaging still generates the public library declarations. Browser tests,
release-tool tests, and VS Code host tests retain their specialized runners.
`pnpm run check` retains Svelte and TypeScript verification alongside Vite+; lint
alone does not replace these checks.

## Shared dependencies

All direct external dependency versions are declared in `pnpm-workspace.yaml`.
Manifests use `catalog:`, and the native library's public Svelte/Tailwind peer ranges use
`catalog:peers`. Internal editor dependencies use `workspace:`. Update the catalog
and regenerate `pnpm-lock.yaml` when changing versions. The Vite+ package, Vite
core alias, Vitest, and V8 coverage provider must remain aligned. The Svelte plugin
uses its Vite 8-compatible major, and the SvelteKit peer used by renderer dependencies
is resolved centrally. JSON Forms remains pinned to `3.9.0-alpha.4`. The shared `svelte2tsx`
override selects a declaration generator whose peer range supports TypeScript 6.

## Dependency ownership

| Package           | Runtime dependencies                                                                                                                       | Development dependencies and peers                                                                                                                                                               |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Workspace root    | None; this is a private tooling workspace.                                                                                                 | Vite+, TypeScript, Fallow, coverage, release tools, and the shadcn comparison formatter.                                                                                                         |
| Native editor     | Unbundled renderer, JSON Forms, Monaco, drag-and-drop, icon, utility and CSS imports; renderer peer providers remain runtime dependencies. | Svelte and Tailwind are host peers and also development dependencies for local builds. Their supported peer ranges match the configured Svelte 5.49+ and Tailwind 4.2+ toolchain.                |
| Web component     | The native editor remains a dependency because the published `src/types.ts` imports and re-exports its types.                              | Svelte, copied UI dependencies and the preview renderer distribution are bundled or copied into `dist`; they are build dependencies. The standalone browser bundle needs no host Svelte runtime. |
| Demo              | Both editor packages, Svelte and the JSON Forms example catalog used by `src/main.ts`.                                                     | Bundlers, compilers, CSS processors, and Playwright.                                                                                                                                             |
| VS Code extension | `vscode` is provided by the extension host; no external npm runtime dependency is shipped.                                                 | esbuild, types, packaging tools and the web component distribution copied by `build.mjs`.                                                                                                        |

A package may intentionally list a host framework in both `peerDependencies` and
`devDependencies`: the peer describes the consumer requirement, while the dev
entry supplies the local compiler/test runtime. Build tools do not belong in a
public package's runtime dependencies. Published declarations and unprocessed CSS
also count as consumer dependencies. In particular, `shadcn-svelte` stays a native
runtime dependency because the exported stylesheet imports its CSS, even though
that package also provides a CLI.

## Dependency update constraints

The 2026-12-02 refresh started with `pnpm -r outdated --long`, checked package
engines and peer requirements, reviewed major-version changes affecting our
commands and asset layout, and resolved the result with
`pnpm install --lockfile-only --strict-peer-dependencies` before installation.
Versions remain centralized in the workspace catalog. TypeScript stays on 6.
The Vite Svelte plugins explicitly preprocess TypeScript scripts so the retained
Svelte compiler can consume optional typed parameters in published renderer components.

| Dependency             | Retained compatible version | Why the newest line is held                                                                                                                                                                                                                       |
| ---------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TypeScript             | 6.0.3                       | Explicit project requirement; do not adopt TypeScript 7.                                                                                                                                                                                          |
| Vitest and V8 coverage | 5.1.1                       | Vite+ 1.8.0 bundles Vitest/browser 5.1.1; coverage 5.1.2 requires the matching 5.1.2 runner/browser.                                                                                                                                              |
| `@lucide/svelte`       | 0.542.0                     | Published renderer peers require `^0.542.0`, excluding 1.x.                                                                                                                                                                                       |
| `tailwind-variants`    | 3.3.1                       | Published renderer peers require `^3.2.2`, excluding 4.x.                                                                                                                                                                                         |
| `monaco-editor`        | 0.55.1                      | The extended renderer peer requires `^0.55.1`; 0.58 is outside that range and reorganizes ESM entry points.                                                                                                                                       |
| `@types/node`          | 22.20.7                     | Keep definitions aligned with the Node 22 runtime rather than Node 26.                                                                                                                                                                            |
| `@types/vscode`        | 1.96.0                      | Match the extension's minimum supported VS Code API, `engines.vscode: ^1.96.0`.                                                                                                                                                                   |
| `bits-ui`              | 2.18.1                      | Version 2.22 changes Select trigger semantics from button to combobox; retain existing inspector and selection behavior.                                                                                                                          |
| `svelte`               | 5.54.1                      | Align with the renderer workspace. This version supports optional snippet parameters and passes the action/DOM timing reproduction. Candidates 5.58.1, 5.59.2, and 5.60.0 change action update timing and break the existing palette integration. |
| `@vscode/vsce`         | 3.9.2                       | Packaging verification is blocked by catalog version parsing in both the current and latest major.                                                                                                                                                |
| `@sveltejs/kit`        | 2.70.4                      | The shared `runed` dependency declares a `^2.21.0` Kit peer, excluding Kit 3.                                                                                                                                                                     |

The refresh passed 87 unit, release, and extension tests, type checks, builds,
release tarball validation, production consumer smoke tests, and Fallow checks.
Browser regressions introduced by the Svelte and Bits UI candidates were removed
by retaining the versions above. The existing browser failures in `monaco`,
`translations`, `schema-selection`, `schema-only-types`, `rules`, and
`horizontal-sizing` remain; these were also reproduced against the earlier source
and tests. The full browser suite is therefore not green.

VSCE is retained at 3.9.2 while extension packaging is blocked by its handling
of the catalog-based `@types/vscode` version. Both 3.9.2 and 4.1.1 reject that
manifest before packaging; a major upgrade is deferred until packaging can be verified.
Do not bypass renderer peer constraints by widening upstream ranges or overriding
Vitest independently of Vite+.

### Major tooling upgrade investigation

The workspace now requires Node `^22.22.0` so `@sveltejs/package` 3.0.3 can use
Chokidar 6 (Node >=22.22). The existing `.node-version` pin, 22.23.5, already meets
this minimum, and CI reads that file. TypeScript remains on 6, matching the
packager's declared TypeScript peer. The [package 3 release notes](https://github.com/sveltejs/kit/releases/tag/%40sveltejs%2Fpackage%403.0.0)
also describe import-alias rewriting; the published package build uses
`tsconfig.package.json` with an empty `paths` map, so editor UI aliases are retained
for host resolution.

`vite-plugin-static-copy` is upgraded to 4.1.1. Its [version-4 migration](https://github.com/sapphi-red/vite-plugin-static-copy/blob/main/CHANGELOG.md#400)
requires file globs instead of matching directories. The demo now copies
`dist/**/*` and strips exactly the `packages/<webcomponent>/dist` prefix. Nested
renderer assets, source maps, and Monaco workers retain their existing URLs under
`editor/`; flattening all files would break those URLs.

The latest published `@chobantonov/jsonforms-svelte-shadcn` 1.0.2 still requires
`@lucide/svelte: ^0.542.0` and `tailwind-variants: ^3.2.2`. Its web component also
declares those dependency ranges. Increasing Node does not resolve these
constraints, and neither major is required by the tooling upgrades above.
All 34 editor and synchronized UI icon import paths exist in Lucide 1.86.0, so
missing entry points are not the reason to defer it. A renderer release must first
validate and declare support for Lucide 1 and tailwind-variants 4.

The [tailwind-variants 4 migration guide](https://github.com/heroui-inc/tailwind-variants/blob/main/.docs/migrations/v3-to-v4.md)
describes changed class merging, empty-string returns, stricter types, and moved
custom merge configuration. Our UI uses ordinary `tv` and `VariantProps`, with no
custom `twMergeConfig` or removed parse hooks. A coordinated renderer upgrade
should still compare generated classes and UI behavior; version 4 bundles its own
merge engine alongside our existing `tailwind-merge` usage. Synchronized UI sources
must continue to be maintained through the shadcn sync workflow.

The sibling renderer workspace now has a pending 2.0.0 release plan with Lucide
1.86.0 and tailwind-variants 4.1.0. It preserves the removed GitHub glyph and
replaces Node environment checks in standalone Web Component builds. The new
renderer recipes and packed/standalone consumers were verified. Its unrelated
pending layout changes remove the `horizontalLayoutWidths` export currently
used by this editor, so an isolated editor rehearsal fails that type check.
Adoption also needs renderer-common, Day.js >=1.11.23, Maska >=3.2.2 and Bits UI

> =2.20.0. Keep the current published renderer catalog until the editor's layout
> integration is migrated and compatible renderer packages are published; do not
> commit local tarball overrides or force incompatible peer ranges.

## Formatting and lint

The root `vite.config.ts` holds the formatter and lint configuration. Generated
output, dependencies, coverage, local Fallow reports, synchronized shadcn UI sources,
and every `**/CHANGELOG.md` are excluded. Changesets owns changelog formatting;
`pnpm run shadcn:check` audits synchronized components separately. Prettier and its
Svelte plugin remain dedicated dependencies of the shadcn comparison tool, which
normalizes upstream sources; repository formatting uses Oxfmt.

## Coverage

Run `pnpm run test-cov`, then open `coverage/index.html`. LCOV is written to
`coverage/lcov.info`. The report measures native editor TypeScript source,
including files without unit tests; Svelte component rendering and the web
component wrapper are verified by browser tests and are not part of this unit
coverage percentage. Type-only declaration files are excluded.

CI generates these reports on pushes and pull requests targeting `master`, uploads
them as the `coverage-reports` artifact for 14 days, and sends LCOV to
[Coveralls](https://coveralls.io/github/kchobantonov/jsonforms-editor?branch=master)
using the workflow's `GITHUB_TOKEN`. The README badge reflects `master` once a
successful upload is available. See [release setup](releases.md) for repository
configuration. Coverage is uploaded before browser checks so a browser failure
still leaves a coverage report to inspect; Pages deployment requires all checks.

## Fallow

`.fallowrc.json` identifies public packages, the native library source entry, standalone entries, browser tests,
and the VS Code webview/host entries that are consumed outside ordinary imports.
Synchronized shadcn sources are excluded from code-health findings. Their build-time
dependencies remain installed; workspace-specific exceptions document dependencies
used only by those excluded sources.

For every change, run lint, formatting, dead-code, and duplication checks. Fix
reported issues, including existing findings, and rerun the affected checks. The separate CI pull-request
job runs `fallow audit` against the PR base and fails on introduced error-severity
findings, writing a GitHub summary. `.fallow/` reports are local ignored artifacts.

### Verified analysis exceptions

Fallow resolves the `svelte` package export condition when tracing native
components. The public `Editor.svelte` component is rendered by both
`apps/jsonforms-svelte-editor-demo/src/NativeHost.svelte` and
`packages/jsonforms-svelte-editor-webcomponent/src/EditorElement.svelte`. Fallow
still reports it as unrendered across the workspace package export boundary, so
only that rule on that exact component is disabled. The component remains
exported and rendered, and both consumers remain covered by browser tests. `EditorShell.svelte` deliberately exports `undo` and
`redo`, called by the public `Editor` component's forwarding methods. Their
matching names are separate Svelte instance APIs, not duplicate barrel exports;
the exact internal exports are excluded from duplicate-export grouping. The
methods and their callers remain intact. Generated import and synchronized UI
dependency exceptions above reflect actual build-time and runtime ownership.

Svelte 5.54.1’s ESM compiler is constrained to its compatible `esrap` 2.2.3
printer, matching the renderer workspace. Newer 2.4 printers can emit optional
TypeScript markers left in this compiler’s AST.
