import {
  createLabelDescriptionFrom,
  getI18nKeyPrefix,
  getI18nKeyPrefixBySchema,
  resolveSchema,
  toDataPath,
  type ControlElement,
  type JsonSchema,
} from "@jsonforms/core";
import type { Document } from "../document/commands/index.js";
import { clone, object } from "../document/value.js";
import {
  translationElements,
  type TranslationElement,
  translationFields,
  translationValue,
  writeTranslation,
} from "../inspector/translations.js";
import { addFormLanguage, formLanguages } from "./form-languages.js";

const slug = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);

function controlSource(document: Document, element: TranslationElement) {
  const { node, parents, registered } = element;
  const control = {
    ...node,
    label: node.label ?? undefined,
  } as unknown as ControlElement;
  const scope = typeof control.scope === "string" ? control.scope : "#";
  const schema = document.schema as JsonSchema | undefined;
  let resolved = registered ? undefined : schema;
  let path = "";
  try {
    path = [...parents, scope].map(toDataPath).filter(Boolean).join(".");
    for (const parent of parents) {
      if (!resolved || !schema) break;
      resolved = resolveSchema(resolved, parent, schema);
      if (resolved?.items)
        resolved = Array.isArray(resolved.items) ? undefined : resolved.items;
    }
    if (resolved && schema && scope !== "#" && scope !== "#/")
      resolved = resolveSchema(resolved, scope, schema);
  } catch {
    // Imported scopes can be malformed. Their literal labels still work.
    resolved = undefined;
  }
  const label = createLabelDescriptionFrom(control, resolved);
  return {
    label: label.show ? label.text : undefined,
    description: resolved?.description,
    path,
    schemaKey: getI18nKeyPrefixBySchema(resolved, undefined),
    implicit: getI18nKeyPrefix(undefined, undefined, path),
  };
}

function containsNamespace(catalog: unknown, prefix: string) {
  const entries = object(catalog);
  if (Object.keys(entries).some((key) => key.startsWith(`${prefix}.`)))
    return true;
  const branch = prefix
    .split(".")
    .reduce<unknown>(
      (value, segment) =>
        Object.hasOwn(object(value), segment)
          ? object(value)[segment]
          : undefined,
      entries,
    );
  return object(branch) === branch;
}

function reserveSchemaKeys(value: unknown, reserved: Set<string>) {
  if (Array.isArray(value)) {
    for (const child of value) reserveSchemaKeys(child, reserved);
  } else {
    const schema = object(value);
    if (typeof schema.i18n === "string")
      reserved.add(schema.i18n.split(".")[0]);
    for (const child of Object.values(schema))
      reserveSchemaKeys(child, reserved);
  }
}

/** Seed missing entries as one immutable edit, preserving all authored values. */
export function seedTranslations(document: Document) {
  const existing = [...translationElements(document)];
  if (!existing.some(({ node }) => translationFields(node.type).length))
    return { document, changed: false };

  const languages = formLanguages(document.translations);
  const english = languages.find((locale) => locale.toLowerCase() === "en");
  const locale = english ?? "en";
  const next = english ? clone(document) : addFormLanguage(document, locale);
  const elements = [...translationElements(next)];
  const catalogs = Object.values(object(document.translations));
  const reserved = new Set(
    catalogs.flatMap((catalog) =>
      Object.keys(object(catalog)).map((key) => key.split(".")[0]),
    ),
  );
  reserveSchemaKeys(document.schema, reserved);
  for (const { node } of elements)
    if (typeof node.i18n === "string") reserved.add(node.i18n.split(".")[0]);
  let changed = false;

  for (const element of elements) {
    const { node } = element;
    const fields = translationFields(node.type);
    if (
      !fields.length ||
      (node.i18n !== undefined && typeof node.i18n !== "string")
    )
      continue;
    const control =
      node.type === "Control" ? controlSource(next, element) : undefined;
    const text = control
      ? control.label
      : node.type === "Label"
        ? node.text
        : node.label;
    const authored = typeof text === "string" && text.trim() ? text : undefined;
    let prefix =
      typeof node.i18n === "string" && node.i18n.trim() ? node.i18n : "";
    if (!prefix) {
      const implicit = control?.implicit;
      const inherited =
        control?.schemaKey ||
        (!element.registered &&
        implicit &&
        catalogs.some((catalog) => containsNamespace(catalog, implicit))
          ? implicit
          : undefined);
      if (inherited) {
        prefix = inherited;
      } else {
        const kind =
          node.type === "Control" ? "field" : node.type.toLowerCase();
        const name = slug(control?.path || authored || "");
        const stem = name ? `${kind}-${name}` : kind;
        prefix = stem;
        for (let index = 2; reserved.has(prefix); index++)
          prefix = `${stem}-${index}`;
      }
      reserved.add(prefix.split(".")[0]);
      node.i18n = prefix;
      changed = true;

      // Unkeyed labels and layout captions can already be looked up by their literal text.
      if (!control && authored)
        for (const language of languages) {
          const value = translationValue(document, language, authored);
          if (typeof value === "string")
            writeTranslation(
              next,
              language,
              `${prefix}.${fields[0][1]}`,
              value,
              true,
            );
        }
    }

    for (const [, suffix] of fields) {
      const value = suffix === "description" ? control?.description : authored;
      if (
        typeof value === "string" &&
        value.trim() &&
        writeTranslation(next, locale, `${prefix}.${suffix}`, value, true)
      )
        changed = true;
    }
  }
  return { document: changed ? next : document, changed };
}
