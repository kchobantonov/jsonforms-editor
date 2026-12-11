import {
  cpSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { withDemoPreview } from "./demo-preview.mjs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";

const source = fileURLToPath(new URL("../", import.meta.url));
const artifacts = path.resolve(
  process.argv[2] === "--editor"
    ? path.join(tmpdir(), "jsonforms-editor-release-packs")
    : (process.argv[2] ?? "/tmp/jsonforms-release-packs"),
);
const overrides = JSON.parse(
  readFileSync(path.join(artifacts, "overrides.json"), "utf8"),
);
const workspace = mkdtempSync(path.join(tmpdir(), "jsonforms-editor-packed-"));
cpSync(source, workspace, {
  recursive: true,
  filter: (file) =>
    !path
      .relative(source, file)
      .split(path.sep)
      .some((part) =>
        ["node_modules", ".git", "dist", ".svelte-kit"].includes(part),
      ),
});
const config = path.join(workspace, "pnpm-workspace.yaml");
writeFileSync(
  config,
  readFileSync(config, "utf8").replace(
    "overrides:\n",
    "overrides:\n" +
      Object.entries(overrides)
        .map(
          ([name, value]) =>
            `  ${JSON.stringify(name)}: ${JSON.stringify(value)}\n`,
        )
        .join(""),
  ),
);
console.log(`Isolated packed consumer: ${workspace}`);
const run = (args, env = {}) => {
  const result = spawnSync("pnpm", args, {
    cwd: workspace,
    stdio: "inherit",
    env: { ...process.env, ...env },
  });
  if (result.status !== 0)
    throw new Error(`pnpm ${args.join(" ")} failed (${result.status})`);
};
run(["install", "--no-frozen-lockfile"]);
run(["install", "--frozen-lockfile", "--offline"]);
// A workspace link would test source again instead of the release artifact.
const demoRoot = path.join(workspace, "apps/jsonforms-svelte-editor-demo");
const demo = JSON.parse(
  readFileSync(path.join(demoRoot, "package.json"), "utf8"),
);
for (const name of Object.keys(overrides)) {
  if (!demo.dependencies?.[name]) continue;
  const installed = realpathSync(path.join(demoRoot, "node_modules", name));
  if (
    installed.startsWith(
      realpathSync(path.join(workspace, "packages")) + path.sep,
    )
  ) {
    throw new Error(`${name}: expected a packed dependency, got ${installed}`);
  }
}

run(["build"]);
run(["typecheck"]);
run(["test"]);
async function browserTest(args) {
  await withDemoPreview({ cwd: workspace }, (url) =>
    run(args, { EDITOR_DEMO_URL: url }),
  );
}
await browserTest([
  "--filter",
  "jsonforms-svelte-editor-demo",
  "exec",
  "node",
  "--experimental-strip-types",
  "tests/npm-consumer.ts",
]);
run(["--filter", "jsonforms-svelte-editor-demo", "build", "--mode", "test"]);
await browserTest(["test:browser"]);
console.log(
  `Packed consumer checks passed. Artifacts retained at ${workspace}`,
);
