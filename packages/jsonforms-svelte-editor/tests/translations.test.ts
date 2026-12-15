import { test } from "vite-plus/test";
import assert from "node:assert/strict";
import { seedTranslations } from "../src/lib/editor/i18n/seed-translations.js";
import {
  initialize,
  updateProperties,
} from "../src/lib/editor/document/commands/index.js";
import {
  projectElementTranslations,
  translationKeys,
  translationValue,
  writeTranslation,
} from "../src/lib/editor/inspector/translations.js";
test("translation edits preserve locales, use JSON Forms suffixes, and do not migrate keys", () => {
  const doc = initialize({
    uischema: { type: "Group", label: "Contact", elements: [] },
    translations: { en: { keep: "Keep" } },
  });
  const keyed = updateProperties(doc, [], {
    elementTranslations: { key: "contact", catalogs: {} },
  });
  const english = updateProperties(keyed, [], {
    elementTranslations: {
      key: "contact",
      catalogs: { en: { translatedLabel: "Contact details" } },
    },
  });
  const bulgarian = updateProperties(english, [], {
    elementTranslations: {
      key: "contact",
      catalogs: { bg: { translatedLabel: "Контакти" } },
    },
  });
  assert.equal(
    translationValue(bulgarian, "en", "contact.label"),
    "Contact details",
  );
  assert.equal(translationValue(bulgarian, "bg", "contact.label"), "Контакти");
  assert.deepEqual(projectElementTranslations(bulgarian, bulgarian.uischema!), {
    key: "contact",
    catalogs: {
      en: { translatedLabel: "Contact details" },
      bg: { translatedLabel: "Контакти" },
    },
  });
  const renamed = updateProperties(bulgarian, [], {
    elementTranslations: {
      key: "newKey",
      catalogs: { en: { translatedLabel: "stale value" } },
    },
  });
  assert.equal(translationValue(renamed, "en", "newKey.label"), undefined);
  assert.equal(
    translationValue(renamed, "en", "contact.label"),
    "Contact details",
  );
  assert.deepEqual(doc.translations, { en: { keep: "Keep" } });
});

test("the translation table includes declared and imported keys and preserves catalog shapes", async () => {
  const { addFormLanguage, formLanguages, removeFormLanguage } =
    await import("../src/lib/editor/i18n/form-languages.js");
  const doc = addFormLanguage(
    initialize({
      uischema: {
        type: "Control",
        scope: "#/properties/contact",
        i18n: "contact",
      },
      translations: {
        en: {
          "contact.label": "Flat",
          contact: { label: "Nested" },
          shared: "Shared",
          metadata: 1,
        },
      },
    }),
    "fr-ca",
  );
  assert.deepEqual(formLanguages(doc.translations), ["en", "fr-CA"]);
  assert.throws(() => addFormLanguage(doc, "EN"), /already exists/);
  assert.throws(() => addFormLanguage(doc, "__proto__"));
  assert.deepEqual(translationKeys(doc), [
    "contact.description",
    "contact.label",
    "shared",
  ]);
  assert.equal(translationValue(doc, "en", "contact.label"), "Flat");
  writeTranslation(doc, "en", "contact.label", "Updated");
  writeTranslation(doc, "fr-CA", "contact.label", "Coordonnées");
  assert.throws(
    () => writeTranslation(doc, "en", "metadata", "No"),
    /conflicts/,
  );
  assert.throws(
    () => writeTranslation(doc, "en", "__proto__.polluted", "No"),
    /valid translation key/,
  );
  assert.deepEqual(doc.translations, {
    en: {
      "contact.label": "Updated",
      contact: { label: "Nested" },
      shared: "Shared",
      metadata: 1,
    },
    "fr-CA": { contact: { label: "Coordonnées" } },
  });
  writeTranslation(doc, "en", "contact.label", "");
  assert.equal(translationValue(doc, "en", "contact.label"), "Nested");
  const removed = removeFormLanguage(doc, "fr-CA");
  assert.deepEqual(formLanguages(removed.translations), ["en"]);
  assert.deepEqual(formLanguages(doc.translations), ["en", "fr-CA"]);
});

test("bulk seeding reserves existing namespaces and preserves translated values", () => {
  const original = initialize({
    schema: {
      type: "object",
      properties: {
        firstName: {
          type: "string",
          title: "Given name",
          description: "Full given name",
        },
        email: { type: "string", i18n: "contactEmail" },
        nickname: { type: "string" },
      },
    },
    translations: {
      en: {
        "contactEmail.label": "Email already translated",
        "field-first-name.label": "Reserved",
      },
      bg: { "Contact details": "Контакти", nickname: { label: "Прякор" } },
    },
    uischema: {
      type: "Group",
      label: "Contact details",
      elements: [
        { type: "Control", scope: "#/properties/firstName" },
        {
          type: "Control",
          scope: "#/properties/firstName",
          label: "Preferred name",
        },
        { type: "Control", scope: "#/properties/email" },
        { type: "Control", scope: "#/properties/nickname" },
        { type: "Label", text: "Note", i18n: "custom-note" },
        { type: "Spacer" },
      ],
    },
  });
  const { document, changed } = seedTranslations(original);
  assert.equal(changed, true);
  const root = document.uischema!;
  assert.deepEqual(
    root.elements!.map((node) => node.i18n),
    [
      "field-first-name-2",
      "field-first-name-3",
      "contactEmail",
      "nickname",
      "custom-note",
      undefined,
    ],
  );
  assert.equal(
    translationValue(document, "en", "field-first-name-2.label"),
    "Given name",
  );
  assert.equal(
    translationValue(document, "en", "field-first-name-2.description"),
    "Full given name",
  );
  assert.equal(
    translationValue(document, "en", "field-first-name-3.label"),
    "Preferred name",
  );
  assert.equal(
    translationValue(document, "en", "field-first-name.label"),
    "Reserved",
  );
  assert.equal(
    translationValue(document, "en", "contactEmail.label"),
    "Email already translated",
  );
  assert.equal(translationValue(document, "bg", "nickname.label"), "Прякор");
  assert.equal(
    translationValue(document, "bg", "group-contact-details.label"),
    "Контакти",
  );
  assert.equal(translationValue(document, "en", "custom-note.text"), "Note");
  assert.equal(original.uischema!.elements![0].i18n, undefined);
  assert.deepEqual(seedTranslations(document), { document, changed: false });
});

test("seeding adds English for nested details and registry templates and respects hidden labels", () => {
  const original = initialize({
    schema: {
      properties: {
        people: {
          type: "array",
          items: {
            properties: {
              fullName: {
                type: "string",
                title: "Full legal name",
                description: "As shown on ID",
              },
            },
          },
        },
      },
    },
    uischema: {
      type: "Control",
      scope: "#/properties/people",
      options: {
        detail: {
          type: "Control",
          scope: "#/properties/fullName",
          label: false,
        },
      },
    },
    uischemas: [
      {
        tester: "person",
        uischema: { type: "Label", text: "Person template" },
      },
    ],
  });
  const { document } = seedTranslations(original);
  assert.equal(
    translationValue(document, "en", "field-people.label"),
    "People",
  );
  assert.equal(
    translationValue(document, "en", "field-people-full-name.label"),
    undefined,
  );
  assert.equal(
    translationValue(document, "en", "field-people-full-name.description"),
    "As shown on ID",
  );
  assert.ok(translationKeys(document).includes("label-person-template.text"));
  assert.equal(
    translationValue(document, "en", "label-person-template.text"),
    "Person template",
  );
  const blank = initialize({});
  assert.deepEqual(seedTranslations(blank), {
    document: blank,
    changed: false,
  });
});
