import { test } from "vite-plus/test";
import assert from "node:assert/strict";
import {
  initialize,
  hasScope,
  brokenScopes,
  addPreset,
  insert,
  move,
  remove,
  fields,
  resolve,
  updateProperties,
} from "../src/lib/editor/document/commands/index.js";

test("adding a textarea is immutable and creates a field and binding together", () => {
  const input = {
    schema: { type: "object", properties: { notes: { type: "string" } } },
    custom: { keep: true },
  };
  const doc = initialize(input),
    next = addPreset(doc, [], "textarea");
  assert.equal(fields(doc.schema).length, 1);
  assert.equal(fields(next.schema).length, 2);
  assert.equal(next.uischema.elements?.at(-1)?.scope, "#/properties/notes2");
  assert.deepEqual(next.uischema.elements?.at(-1)?.options, { multi: true });
  assert.deepEqual(next.custom, { keep: true });
  assert.equal("uischema" in input, false);
});
test("escaped nested fields bind and required belongs to the owning object", () => {
  const doc = initialize({
    schema: {
      type: "object",
      properties: {
        "a/b": { type: "object", properties: { "c~d": { type: "string" } } },
      },
    },
  });
  const scope = fields(doc.schema).at(-1)!.scope;
  assert.equal(scope, "#/properties/a~1b/properties/c~0d");
  assert.equal(resolve(doc.schema, scope).type, "string");
  const bound = insert(doc, [], { type: "Control", scope });
  const changed = updateProperties(bound, [0], {
    label: "Nested",
    multi: true,
    required: true,
  });
  assert.deepEqual(resolve(changed.schema, "#/properties/a~1b").required, [
    "c~d",
  ]);
});
test("moves adjust shifted destination indexes and reject cycles", () => {
  let doc = initialize({});
  doc = addPreset(doc, [], "text");
  doc = addPreset(doc, [], "Group");
  const moved = move(doc, [0], [1]);
  assert.equal(moved.uischema.elements?.[0].type, "Group");
  assert.equal(moved.uischema.elements?.[0].elements?.[0].type, "Control");
  assert.throws(() => move(moved, [0], [0, 0]));
  assert.deepEqual(remove(moved, [0]).schema, moved.schema);
});
test("categorization accepts only categories and remains editable when empty", () => {
  let doc = addPreset(initialize({}), [], "Categorization");
  assert.throws(() => addPreset(doc, [0], "text"));
  doc = remove(doc, [0, 0]);
  assert.deepEqual(doc.uischema.elements?.[0].elements, []);
  doc = addPreset(doc, [0], "Category");
  assert.equal(doc.uischema.elements?.[0].elements?.length, 1);
});
test("malformed source does not initialize a crashable canvas", () => {
  assert.throws(() =>
    initialize({ uischema: { type: "Group", elements: ["bad"] } }),
  );
});

test("missing control bindings are detected without treating empty or boolean schemas as missing", () => {
  const doc = initialize({
    schema: { type: "object", properties: { empty: {}, never: false } },
    uischema: {
      type: "VerticalLayout",
      elements: [{ type: "Control", scope: "#/properties/missing" }],
    },
  });
  assert.equal(hasScope(doc.schema, "#/properties/empty"), true);
  assert.equal(hasScope(doc.schema, "#/properties/never"), true);
  assert.deepEqual(brokenScopes(doc), ["#/properties/missing"]);
});

import { elementId } from "../src/lib/editor/document/identity.js";
import { applyDrop, canDrop } from "../src/lib/editor/dnd/drop-handler.js";
test("drag commands preserve identities, reorder atomically, reject cycles and leave JSON clean", () => {
  let doc = addPreset(addPreset(initialize({}), [], "text"), [], "Group");
  const root = elementId(doc.uischema);
  const field = elementId(doc.uischema.elements![0]);
  const group = elementId(doc.uischema.elements![1]);
  const payload = { kind: "canvas-node" as const, elementId: field };
  const nested = applyDrop(doc, payload, group, 0);
  assert.equal(nested.uischema.elements!.length, 1);
  assert.equal(elementId(nested.uischema.elements![0].elements![0]), field);
  assert.equal(doc.uischema.elements!.length, 2);
  assert.equal(
    canDrop(nested, { kind: "canvas-node", elementId: group }, group),
    false,
  );
  const moved = applyDrop(nested, payload, root, 0);
  assert.equal(elementId(moved.uischema.elements![0]), field);
  const reordered = applyDrop(moved, payload, root, 1);
  assert.equal(elementId(reordered.uischema.elements![1]), field);
  assert.equal(JSON.stringify(reordered).includes(field), false);
  const inserted = applyDrop(
    reordered,
    { kind: "palette-item", preset: "textarea" },
    root,
    0,
  );
  assert.equal(inserted.uischema.elements![0].options?.multi, true);
});

test("presentation and action elements edit UI content without creating schema fields", () => {
  const original = initialize({ schema: { type: "object", properties: {} } });
  const label = addPreset(original, [], "Label");
  const button = addPreset(label, [], "Button");
  const editedLabel = updateProperties(button, [0], {
    label: "Instructions",
    multi: false,
    required: false,
  });
  const editedButton = updateProperties(editedLabel, [1], {
    label: "Save",
    action: "save",
    multi: false,
    required: false,
  });
  assert.deepEqual(editedButton.schema, original.schema);
  assert.equal(editedButton.uischema.elements?.[0].text, "Instructions");
  assert.equal(editedButton.uischema.elements?.[1].action, "save");
  assert.equal(editedButton.uischema.elements?.[1].label, "Save");
  assert.equal(original.uischema, undefined);
});

test("root controls accept both JSON Forms root scope spellings", () => {
  for (const scope of ["#", "#/"]) {
    const doc = initialize({
      schema: { type: ["string", "boolean", "integer", "null"] },
      uischema: { type: "Control", scope },
    });
    assert.equal(hasScope(doc.schema, scope), true);
    assert.equal(hasScope(false, scope), true);
    assert.equal(hasScope(undefined, scope), false);
    assert.equal(resolve(doc.schema, scope), doc.schema);
    assert.deepEqual(brokenScopes(doc), []);
    const changed = updateProperties(doc, [], {
      schemaTypes: ["string", "boolean"],
    });
    assert.deepEqual(changed.schema.type, ["string", "boolean"]);
    assert.equal(changed.uischema.scope, scope, "preserve the source binding");
    assert.deepEqual(doc.schema.type, ["string", "boolean", "integer", "null"]);
  }
});

test("conditional composition controls resolve explicit and inferred schema paths", () => {
  const doc = initialize({
    schema: {
      type: "object",
      properties: { recurrence: { type: "string" } },
      anyOf: [
        {
          if: { properties: { recurrence: { const: "Never" } } },
          then: {
            properties: {
              lastname: { type: "string" },
              age: { type: "number" },
            },
          },
        },
      ],
    },
    uischema: {
      type: "VerticalLayout",
      elements: [
        { type: "Control", scope: "#/anyOf/0/then/properties/lastname" },
        { type: "Control", scope: "#/properties/age" },
      ],
    },
  });
  assert.deepEqual(brokenScopes(doc), []);
  assert.equal(
    resolve(doc.schema, "#/anyOf/0/then/properties/lastname").type,
    "string",
  );
  assert.equal(resolve(doc.schema, "#/properties/age").type, "number");
  assert.equal(hasScope(doc.schema, "#/properties/missing"), false);
  assert.equal(
    hasScope(doc.schema, "#/anyOf/9/then/properties/lastname"),
    false,
  );
  const changed = updateProperties(doc, [1], { schemaTypes: ["integer"] });
  assert.equal(
    resolve(changed.schema, "#/anyOf/0/then/properties/age").type,
    "integer",
  );
  assert.equal(Object.hasOwn(changed.schema.properties, "age"), false);
  assert.equal(resolve(doc.schema, "#/properties/age").type, "number");
});

test("removing the UI root omits the UI schema and preserves all other form parts", () => {
  for (const uischema of [
    {
      type: "VerticalLayout",
      elements: [{ type: "Control", scope: "#/properties/name" }],
    },
    { type: "Control", scope: "#" },
  ]) {
    const doc = initialize({
      schema: { type: "object", properties: { name: { type: "string" } } },
      data: { name: "Ada" },
      uischema,
    });
    const next = remove(doc, []);
    assert.equal(Object.hasOwn(next, "uischema"), false);
    assert.deepEqual(next.schema, doc.schema);
    assert.deepEqual(next.data, doc.data);
    assert.deepEqual(doc.uischema, uischema);
  }
  for (const data of [{ name: "Ada" }, [1, 2], "text", 0, false, null]) {
    const doc = initialize({
      data,
      uischema: { type: "VerticalLayout", elements: [] },
    });
    assert.deepEqual(
      remove(doc, []),
      { data },
      "data-only forms remain available for runtime schema generation",
    );
  }
});
