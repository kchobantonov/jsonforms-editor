# Editor behavior and implementation guidance

Preserve parity between the native Svelte editor and its web component. Use the
installed JSON Forms and Svelte renderer packages as the runtime contract, and
keep portable JSON Forms schema and UI schema behavior intact. Record non-obvious
editor behavior and platform limitations in `docs/form-editor/`, with a regression
case where practical. Distinguish executable tests from proposed acceptance cases.

The web component owns the synchronized shadcn components under
`packages/jsonforms-svelte-editor-webcomponent/src/components/ui/`. Use the
shadcn audit/sync commands for updates; do not silently customize those sources.

# Shared dependencies and tooling

Keep external dependency versions in `pnpm-workspace.yaml`. Package manifests
consume `catalog:` (or `catalog:peers` for public host framework peer ranges), and
internal packages use `workspace:`. Keep the Vite+ package, Vite core alias, Vitest,
and coverage provider versions aligned. Commit the regenerated lockfile.

Use Vite+ for builds, task running, unit tests, linting, and formatting. Retain
Svelte packaging, svelte-check, TypeScript checks, and Playwright browser tests.
Formatting and lint exclude generated output, synchronized shadcn UI sources,
and `**/CHANGELOG.md`. Let Changesets maintain changelog formatting.

# Implementation verification

After every implementation, before reporting the work complete:

- Run tests relevant to the affected behavior and packages. For UI behavior,
  exercise both native and web component integrations where applicable.
- Run repository lint and formatting checks: `pnpm run lint` and
  `pnpm run check-format`.
- Run `pnpm run typecheck` for TypeScript and Svelte changes, and relevant builds
  for packaging or build-tool changes.
- Run both Fallow checks: `pnpm exec fallow dead-code` for unused files, exports,
  types, and dependencies, and `pnpm exec fallow dupes` for duplicate code.

Review findings and fix errors, unused code, and unnecessary duplication introduced
by the change. Do not suppress findings merely to pass checks. Report remaining
warnings, failures, or findings accurately, distinguishing existing findings from
those introduced by the change. See [development checks](docs/linting-and-formatting.md).

# Changesets

For every publishable change to a public editor package, include a Markdown
changeset under `.changeset/` in the same change. Select the affected public
package and an appropriate patch, minor, or major bump; the fixed Changesets group
releases both public packages together. An existing pending changeset may cover
the change if its release note still describes it accurately. Changes limited to
private applications, tooling, or documentation do not need a changeset.
