import { test } from "vite-plus/test";
import assert from "node:assert/strict";
import {
  initialize,
  updateProperties,
} from "../src/lib/editor/document/commands/index.js";
import { inspectorDefinition } from "../src/lib/editor/inspector/definition.js";
test("Columns is contextual and belongs to the UI placement only", () => {
  const document = initialize({
    schema: { type: "object", properties: { text: { type: "string" } } },
    uischema: {
      type: "HorizontalLayout",
      elements: [
        { type: "Control", scope: "#/properties/text" },
        { type: "Control", scope: "#/properties/text" },
        { type: "Group", elements: [] },
      ],
    },
  });
  assert.ok(
    inspectorDefinition(document, document.uischema!.elements![0]).fields.some(
      (f) => f.key === "columns",
    ),
  );
  assert.equal(
    inspectorDefinition(document, document.uischema!).fields.some(
      (f) => f.key === "columns",
    ),
    false,
  );
  const sized = updateProperties(document, [0], { columns: 4 });
  assert.deepEqual(sized.schema, document.schema);
  assert.deepEqual(sized.uischema!.elements![0].options, {
    layout: { span: 4 },
  });
  assert.equal(sized.uischema!.elements![1].options, undefined);
  const cleared = updateProperties(sized, [0], { columns: "auto" });
  assert.equal(cleared.uischema!.elements![0].options, undefined);
  assert.throws(() => updateProperties(document, [0], { columns: 17 }));
  assert.equal(
    inspectorDefinition(
      document,
      document.uischema!.elements![2],
    ).uischema.elements.filter((g) => g.label === "Layout").length,
    1,
  );
});

test("span edits preserve vendor options and honor the parent grid", () => {
  const document = initialize({
    schema: { type: "string" },
    config: { jsonformsExtended: { layoutDefaults: { gridColumns: 8 } } },
    uischema: {
      type: "HorizontalLayout",
      options: { gridColumns: 6 },
      elements: [
        {
          type: "Control",
          scope: "#",
          options: {
            columns: 3,
            vendor: true,
            layout: { minWidth: 0, span: 2 },
          },
        },
      ],
    },
  });
  const node = document.uischema!.elements![0];
  const definition = inspectorDefinition(document, node);
  assert.equal(definition.data.columns, 2);
  assert.equal(
    definition.fields.find((field) => field.key === "columns")!.oneOf!.at(-1)!
      .const,
    6,
  );
  assert.throws(() => updateProperties(document, [0], { columns: 7 }));
  const sized = updateProperties(document, [0], { columns: 1 });
  assert.deepEqual(sized.uischema!.elements![0].options, {
    columns: 3,
    vendor: true,
    layout: { minWidth: 0, span: 1 },
  });
  const cleared = updateProperties(sized, [0], { columns: "auto" });
  assert.deepEqual(cleared.uischema!.elements![0].options, {
    columns: 3,
    vendor: true,
    layout: { minWidth: 0 },
  });
  assert.deepEqual(node.options, {
    columns: 3,
    vendor: true,
    layout: { minWidth: 0, span: 2 },
  });
});
