# Build, releases, and GitHub Pages

This repository follows the `jsonforms-react-renderers` CI and Changesets workflow, using `master` as its base branch. Both editor packages are public npm packages; the demo, VS Code extension, and workspace root remain private.

## Repository setup

- In GitHub **Settings → Pages → Build and deployment**, choose **GitHub Actions**.
- In **Settings → Actions → General**, allow GitHub Actions to create and approve pull requests so Changesets can open its release PR.
- Add the **NPM_TOKEN** Actions secret with permission to publish both `@chobantonov/jsonforms-svelte-editor` and `@chobantonov/jsonforms-svelte-editor-webcomponent`. Follow the same npm organization/token setup as `jsonforms-react-renderers`.
- Allow the `github-pages` environment to deploy from `master`.

The deployed demo is at https://kchobantonov.github.io/jsonforms-editor/. The build uses `/jsonforms-editor/` as its Vite base and tests the production demo at that path before deploying. Pull requests run checks without deployment permissions.

## Builds

`pnpm build:pages` builds the editor packages and production demo. CI uses Node 22, Vite+, pnpm, a frozen lockfile, and Ubuntu 24.04 for Playwright compatibility. It builds the editor packages, demo, and VS Code extension and runs type checks, release policy tests, public package tests with LCOV coverage, VS Code support unit tests, release tarball validation, and browser regressions against a separate build containing test fixtures. Coverage is retained for 14 days and submitted to Coveralls; enable this repository in Coveralls to receive reports. Coverage measures native editor TypeScript source and includes an HTML report at `coverage/index.html`; see [development checks](linting-and-formatting.md).

`pnpm test:packed:editor` installs the validated editor tarballs into an isolated copy of the workspace, then builds and checks the consumer and runs native and web component smoke tests plus browser regressions. CI runs this after packing. `pnpm test:packed /path/to/renderer-packs` remains available for testing external renderer tarballs.

Only the production demo is uploaded to Pages; deployment waits for every build check to pass.

`pnpm release:pack` builds and validates the pending release versions in temporary tarballs without changing working-tree package versions. Tarballs are checked with publint and rejected if local dependency protocols remain. Output defaults to `/tmp/jsonforms-editor-release-packs`; CI retains tarballs as an artifact.

## Releases

Both public editor packages form one fixed Changesets group and release at the same version. The private applications are excluded. `pnpm test:release` verifies the package policy, dependency rewriting in rehearsal tarballs, and pre-1.0 versioning with Changesets 3. It also runs before automated versioning and publication.

1. Run `pnpm changeset`, select the affected packages, and describe the change. Commit its generated Markdown file with the implementation.
2. On `master`, the release workflow creates or updates a `task: release` PR. It updates versions, changelogs, workspace dependencies, and the lockfile.
3. Review and merge that PR. Changesets builds and validates packages, publishes them to npm, and creates GitHub releases and tags.

The release workflow can also be run manually on `master`. `pnpm changeset:publish` performs a real npm publication; `pnpm release:pack` is the local rehearsal command. No npm publication or Pages deployment is performed simply by adding these files locally.

The initial changeset proposes version 0.1.1 for both editor packages.
