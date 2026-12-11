import { spawn } from "node:child_process";
import { createServer } from "node:net";

async function previewResponds(url) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

async function waitForPreview(server, url) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (server.exitCode !== null) throw new Error("Preview server exited");
    if (await previewResponds(url)) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("Preview server did not start");
}

/** Run a consumer against a temporary preview server, including failure cleanup. */
export async function withDemoPreview(
  { cwd = process.cwd(), base } = {},
  test,
) {
  const reservation = createServer();
  await new Promise((resolve) => reservation.listen(0, "127.0.0.1", resolve));
  const port = reservation.address().port;
  await new Promise((resolve) => reservation.close(resolve));
  const url = `http://127.0.0.1:${port}${base ?? ""}`;
  const server = spawn(
    "pnpm",
    [
      "--filter",
      "jsonforms-svelte-editor-demo",
      "exec",
      "vp",
      "preview",
      "--host",
      "127.0.0.1",
      "--port",
      String(port),
      "--strictPort",
      ...(base === undefined ? [] : ["--base", base]),
    ],
    { cwd, stdio: "inherit", detached: true },
  );
  try {
    await waitForPreview(server, url);
    await test(url);
  } finally {
    try {
      process.kill(-server.pid, "SIGTERM");
    } catch {}
  }
}
