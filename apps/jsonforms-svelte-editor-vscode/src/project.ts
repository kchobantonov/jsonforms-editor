import { isDeepStrictEqual } from "node:util";

/** File association and serialization are independent of VS Code for deterministic tests. */
export const parts = [
  "schema",
  "uischema",
  "data",
  "uischemas",
  "config",
  "i18n",
] as const;
export type Part = (typeof parts)[number];
export type Model = Record<string, unknown>;
export type Resources = Partial<Record<Part, string>>;
export interface FileStore {
  read(uri: string): Promise<string | undefined>;
  write(uri: string, text: string): Promise<void>;
  delete(uri: string): Promise<void>;
  resolve(base: string, relative: string): string;
}
export interface Project {
  uri: string;
  model: Model;
  resources?: Resources;
  targets: Partial<Record<Exclude<Part, "i18n"> | "translations", string>>;
  originals: Record<string, string | undefined>;
}
export function record(value: unknown): value is Model {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
export function model(value: unknown): Model {
  if (!record(value)) throw new Error("A form model must be a JSON object.");
  if (
    value.schema !== undefined &&
    typeof value.schema !== "boolean" &&
    !record(value.schema)
  )
    throw new Error("schema must be an object or boolean.");
  if (value.uischema !== undefined) {
    const visit = (ui: unknown) => {
      if (!record(ui) || typeof ui.type !== "string")
        throw new Error("Every UI schema element needs a type.");
      if (ui.elements !== undefined) {
        if (!Array.isArray(ui.elements))
          throw new Error("UI schema elements must be an array.");
        ui.elements.forEach(visit);
      }
    };
    visit(value.uischema);
  }
  if (value.config !== undefined && !record(value.config))
    throw new Error("config must be an object.");
  if (value.uischemas !== undefined && !Array.isArray(value.uischemas))
    throw new Error("uischemas must be an array.");
  return structuredClone(value);
}
function parse(text: string, uri: string): unknown {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ""));
  } catch (error) {
    throw new Error(`Invalid JSON in ${uri}: ${String(error)}`);
  }
}
export function inferPart(name: string): Part | undefined {
  return parts.find((part) => name.toLowerCase().endsWith(`.${part}.json`));
}
export function relativePath(path: unknown): string {
  if (
    typeof path !== "string" ||
    !path ||
    path.includes("\\") ||
    path.startsWith("/") ||
    /^[a-z][a-z\d+.-]*:/i.test(path) ||
    path.split("/").some((segment) => segment === "..") ||
    !path.endsWith(".json")
  ) {
    throw new Error(
      "Project file paths must be relative JSON paths within the project directory (no ../ or absolute paths).",
    );
  }
  return path;
}
export async function loadProject(
  uri: string,
  store: FileStore,
): Promise<Project> {
  const text = await store.read(uri);
  if (text === undefined) throw new Error(`File not found: ${uri}`);
  if (uri.endsWith(".form-project.json"))
    throw new Error(
      "Use .form.json with embedded parts and an optional resources mapping; move inline model properties to the top level.",
    );
  // A new form may be blank; referenced part files stay strict JSON.
  const value = text.trim() === "" ? {} : parse(text, uri);
  if (!record(value)) throw new Error("A form must be a JSON object.");
  if (Object.hasOwn(value, "translations"))
    throw new Error("Use i18n instead of translations in .form.json files.");
  if (value.resources !== undefined && !record(value.resources))
    throw new Error(
      "Form resources must be a mapping of part names to relative JSON paths.",
    );
  const embedded = Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => key !== "resources")
      .map(([key, content]) => [
        key === "i18n" ? "translations" : key,
        content,
      ]),
  );
  const project: Project = {
    uri,
    resources: value.resources as Resources | undefined,
    model: embedded,
    targets: {},
    originals: { [uri]: text },
  };
  const assigned = new Set([uri]);
  for (const [resource, path] of Object.entries(project.resources ?? {})) {
    if (!parts.includes(resource as Part))
      throw new Error(`Unknown form resource: ${resource}`);
    const part =
      resource === "i18n"
        ? "translations"
        : (resource as Exclude<Part, "i18n">);
    if (Object.hasOwn(project.model, part))
      throw new Error(`${part} cannot be both inline and file-backed.`);
    const target = store.resolve(uri, relativePath(path));
    if (assigned.has(target))
      throw new Error(
        "Each form part must use a different file, separate from the .form.json file.",
      );
    assigned.add(target);
    project.targets[part] = target;
    const content = await store.read(target);
    project.originals[target] = content;
    if (content !== undefined) project.model[part] = parse(content, target);
  }
  project.model = model(project.model);
  return project;
}
export function serialize(value: unknown, original?: string): string {
  const indent = original?.match(/\n([\t ]+)\S/)?.[1] ?? "  ";
  const eol = original?.includes("\r\n") ? "\r\n" : "\n";
  return JSON.stringify(value, null, indent).replace(/\n/g, eol) + eol;
}
/** Convert the editor model to embedded file parts, using i18n on disk. */
export function formFile(value: Model): Model {
  const result = model(value);
  if (Object.hasOwn(result, "resources") || Object.hasOwn(result, "i18n"))
    throw new Error(
      "resources and i18n are file-format fields, not editor model properties.",
    );
  return Object.fromEntries(
    Object.entries(result).map(([key, content]) => [
      key === "translations" ? "i18n" : key,
      content,
    ]),
  );
}
/** Missing mapped parts delete the part file; unmapped parts remain embedded. */
export function writes(
  project: Project,
  next: Model,
): Map<string, string | undefined> {
  const inline = formFile(next);
  const result = new Map<string, string | undefined>();
  for (const [part, target] of Object.entries(project.targets)) {
    const resource = part === "translations" ? "i18n" : part;
    result.set(
      target,
      Object.hasOwn(inline, resource)
        ? serialize(inline[resource], project.originals[target])
        : undefined,
    );
    delete inline[resource];
  }
  if (project.resources !== undefined) inline.resources = project.resources;
  result.set(project.uri, serialize(inline, project.originals[project.uri]));
  // Preserve original bytes for semantically unchanged files.
  for (const [uri, text] of result) {
    const old = project.originals[uri];
    if (
      old !== undefined &&
      old.trim() !== "" &&
      text !== undefined &&
      isDeepStrictEqual(parse(old, uri), parse(text, uri))
    )
      result.set(uri, old);
  }
  return result;
}
export async function saveProject(
  project: Project,
  next: Model,
  store: FileStore,
): Promise<void> {
  const planned = writes(project, next);
  // Check every associated file before any writes, even if only another part changed.
  for (const [uri, original] of Object.entries(project.originals)) {
    if ((await store.read(uri)) !== original)
      throw new Error(
        `File changed outside the designer: ${uri}. Revert/reopen to reload it before saving.`,
      );
  }
  const completed: string[] = [];
  try {
    for (const [uri, text] of planned) {
      if (text === project.originals[uri]) continue;
      if (text === undefined) await store.delete(uri);
      else await store.write(uri, text);
      completed.push(uri);
    }
  } catch (error) {
    const failures: string[] = [];
    for (const uri of completed.reverse()) {
      try {
        if ((await store.read(uri)) !== planned.get(uri)) {
          failures.push(uri);
          continue;
        }
        const old = project.originals[uri];
        if (old === undefined) await store.delete(uri);
        else await store.write(uri, old);
      } catch {
        failures.push(uri);
      }
    }
    throw new Error(
      `Save failed: ${String(error)}${failures.length ? `. Could not restore: ${failures.join(", ")}` : ". Earlier writes were restored."}`,
    );
  }
  for (const [uri, text] of planned) project.originals[uri] = text;
  project.model = structuredClone(next);
}
