import { formLanguages } from "../i18n/form-languages.js";
import { object, type ObjectValue } from "../document/value.js";
import type { InitialForm, JsonValue } from "../document/types.js";

const safe = (key: string) =>
  key && !["__proto__", "constructor", "prototype"].includes(key);
const own = (value: unknown, key: string) =>
  Object.hasOwn(object(value), key) ? object(value)[key] : undefined;

export function translationFields(type: string): [string, string, string][] {
  const label: [string, string, string] = [
    "translatedLabel",
    type === "Label" ? "text" : "label",
    "Translated label/text",
  ];
  if (type === "Control")
    return [
      label,
      ["translatedDescription", "description", "Translated description"],
    ];
  return ["Group", "Category", "Label", "Button"].includes(type) ? [label] : [];
}

function catalogPath(catalog: unknown, key: string) {
  return Object.hasOwn(object(catalog), key) ? [key] : key.split(".");
}

export function translationValue(
  document: InitialForm,
  locale: string,
  key: string,
): JsonValue | undefined {
  const catalog = own(document.translations, locale);
  return catalogPath(catalog, key).reduce<JsonValue | undefined>(own, catalog);
}

export function writeTranslation(
  document: InitialForm,
  locale: string,
  key: string,
  value: string,
  missingOnly = false,
): boolean {
  const path = catalogPath(own(document.translations, locale), key);
  if (![locale, ...path].every(safe)) {
    if (missingOnly) return false;
    throw new Error("Choose a valid translation key and locale.");
  }
  const existing = translationValue(document, locale, key);
  if (value === existing || (missingOnly && existing !== undefined))
    return false;
  if (existing !== undefined && typeof existing !== "string")
    throw new Error("Translation key conflicts with an existing value.");
  if (!missingOnly && !value && existing === undefined) return false;
  if (
    document.translations !== undefined &&
    object(document.translations) !== document.translations
  )
    throw new Error("Translations must be an object.");
  let parent = object((document.translations ??= {}));
  for (const segment of [locale, ...path.slice(0, -1)]) {
    const current = own(parent, segment);
    if (current !== undefined && object(current) !== current) {
      if (missingOnly) return false;
      throw new Error("Translation key conflicts with an existing value.");
    }
    parent = object((parent[segment] ??= {}));
  }
  const leaf = path.at(-1)!;
  if (value || missingOnly) parent[leaf] = value;
  else delete parent[leaf];
  return true;
}

export interface TranslationElement {
  node: ObjectValue & { type: string };
  parents: string[];
  registered: boolean;
}

export function* translationElements(document: InitialForm) {
  function* visit(
    value: unknown,
    parents: string[],
    registered: boolean,
  ): Generator<TranslationElement> {
    const node = object(value);
    if (typeof node.type !== "string") return;
    yield { node: node as TranslationElement["node"], parents, registered };
    if (Array.isArray(node.elements))
      for (const child of node.elements)
        yield* visit(child, parents, registered);
    const detail = object(node.options).detail;
    if (detail && typeof detail === "object" && !Array.isArray(detail)) {
      const scopes =
        typeof node.scope === "string" ? [...parents, node.scope] : parents;
      yield* visit(detail, scopes, registered);
    }
  }

  yield* visit(document.uischema, [], false);
  if (Array.isArray(document.uischemas))
    for (const entry of document.uischemas)
      yield* visit(object(entry).uischema, [], true);
}

export function translationKeys(document: InitialForm) {
  const keys = new Set<string>();
  function catalog(value: unknown, path: string[] = []) {
    for (const [segment, child] of Object.entries(object(value))) {
      const next = [...path, segment];
      if (typeof child === "string") keys.add(next.join("."));
      else catalog(child, next);
    }
  }
  for (const locale of formLanguages(document.translations))
    catalog(own(document.translations, locale));
  for (const { node } of translationElements(document)) {
    if (typeof node.i18n === "string" && node.i18n.trim())
      for (const [, suffix] of translationFields(node.type))
        keys.add(`${node.i18n}.${suffix}`);
  }
  return [...keys].sort((a, b) => a.localeCompare(b));
}

export function projectElementTranslations(
  document: InitialForm,
  node: ObjectValue,
) {
  const key = typeof node.i18n === "string" ? node.i18n : "";
  const fields = translationFields(String(node.type));
  return {
    key,
    catalogs: Object.fromEntries(
      formLanguages(document.translations).map((locale) => [
        locale,
        Object.fromEntries(
          fields.flatMap(([field, suffix]) => {
            const value = key
              ? translationValue(document, locale, `${key}.${suffix}`)
              : undefined;
            return typeof value === "string" ? [[field, value]] : [];
          }),
        ),
      ]),
    ),
  };
}

export function applyTranslations(
  document: InitialForm,
  node: Record<string, JsonValue>,
  data: Record<string, unknown>,
) {
  if (!("elementTranslations" in data)) return;
  const translations = object(data.elementTranslations);
  const previous = node.i18n;
  const prefix =
    typeof translations.key === "string" ? translations.key.trim() : "";
  if (prefix) node.i18n = prefix;
  else delete node.i18n;
  // A key change selects a different namespace.
  if (!prefix || prefix !== previous) return;
  const fields = translationFields(String(node.type));
  for (const [locale, catalog] of Object.entries(
    object(translations.catalogs),
  )) {
    for (const [field, suffix] of fields) {
      const value = object(catalog)[field];
      const key = `${prefix}.${suffix}`;
      if (
        typeof value === "string" &&
        value !== translationValue(document, locale, key)
      )
        writeTranslation(document, locale, key, value);
    }
  }
}
