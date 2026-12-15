<script lang="ts">
  import type { JsonFormsChangeEvent } from "@chobantonov/jsonforms-svelte";
  import { RuleEffect, type JsonSchema, type Layout } from "@jsonforms/core";
  import { useEditorI18n } from "../../i18n/context.js";
  import { inspectorRenderers } from "../../inspector/renderers/index.js";
  import { inspectorDefinition } from "../../inspector/definition.js";
  import { inspectorSession, ruleEditorMode } from "../../inspector/context.js";
  import { elementId } from "../../document/identity.js";
  import type { EditorSession } from "../../document/history-store.svelte.js";
  import { schemaOccurrences } from "../../document/schema-usage.js";
  import { elementLabel } from "../../registrations/element-presentation.js";
  import { setContext } from "svelte";
  import { JsonForms } from "@chobantonov/jsonforms-svelte";
  import {
    shadcnRenderers,
    shadcnCells,
    PortalTargetContextSymbol,
  } from "@chobantonov/jsonforms-svelte-shadcn";

  let { session, mode }: { session: EditorSession; mode: string } = $props();
  const i18n = useEditorI18n();
  let container: HTMLDivElement;
  let dataRevision = $state(0);
  setContext(PortalTargetContextSymbol, () => container);
  setContext(inspectorSession, () => session);
  setContext(ruleEditorMode, () => mode);

  const scope = $derived(session.unplacedSchemaSelection);
  const node = $derived(
    scope
      ? { type: "Control", scope }
      : session.hasSelection
        ? session.node
        : undefined,
  );
  const form = $derived(
    node && inspectorDefinition(session.document, node, !!scope),
  );
  const placements = $derived(
    !scope && node?.type === "Control"
      ? schemaOccurrences(session.layout).filter(
          (item) => item.scope === (node.scope === "#/" ? "#" : node.scope),
        )
      : [],
  );
  const placement = $derived(
    placements.length > 1 ? JSON.stringify(session.selected) : undefined,
  );
  const key = $derived(
    scope ?? (node ? `${elementId(node)}:${session.ruleFocus}` : "empty"),
  );

  const schema = $derived.by((): JsonSchema => {
    const properties = Object.fromEntries(
      Object.entries(form?.schema.properties ?? {}).map(([key, value]) => [
        key,
        {
          ...value,
          ...(value.description
            ? { description: i18n.t(value.description) }
            : {}),
          ...(value.oneOf
            ? {
                oneOf: value.oneOf.map((choice) => ({
                  ...choice,
                  title: i18n.t(choice.title),
                })),
              }
            : {}),
          title: i18n.t(value.title),
        },
      ]),
    );
    if (placement)
      properties.placement = {
        type: "string",
        title: i18n.t("Control placement"),
        oneOf: placements.map(({ path, label }) => ({
          const: JSON.stringify(path),
          title: label,
        })),
      };
    return { type: "object", properties };
  });

  const uischema = $derived.by((): Layout => {
    const elements: Layout["elements"] = [];
    function text(label: string, variant: string) {
      const element = { type: "InspectorText", label, options: { variant } };
      elements.push(element);
    }
    text("Properties", "panel-heading");
    if (scope) {
      text(i18n.t("Schema field"), "heading");
      text(scope, "text");
    } else if (node) {
      if (placement) {
        text(
          i18n.t(
            "This field has multiple controls. Choose which placement to edit. Schema properties are shared; UI options belong to the selected placement.",
          ),
          "hint",
        );
        elements.push({
          type: "Control",
          scope: "#/properties/placement",
          options: { editorControl: "placement" },
        });
      }
      text(
        `${i18n.t(elementLabel(node.type))} ${i18n.t("properties")}`,
        "heading",
      );
    } else {
      text(i18n.t("Select an element to edit its properties."), "hint");
    }
    for (const group of form?.uischema.elements ?? []) {
      const element = {
        ...group,
        label: i18n.t(group.label),
        elements: group.elements.map((control) => ({
          ...control,
          options: { ...control.options, showUnfocusedDescription: true },
        })),
        ...(session.locked && group.label !== "Rules"
          ? {
              rule: {
                effect: RuleEffect.DISABLE,
                condition: { scope: "#", schema: {} },
              },
            }
          : {}),
      };
      elements.push(element);
    }
    return { type: "VerticalLayout", elements };
  });
  const data = $derived.by(() => {
    // Refresh the projection after a rejected command.
    void dataRevision;
    return { ...form?.data, ...(placement === undefined ? {} : { placement }) };
  });
  const renderers = [...inspectorRenderers, ...shadcnRenderers];

  function change({ data: next, errors }: JsonFormsChangeEvent) {
    if (!form || !next || typeof next !== "object" || Array.isArray(next))
      return;
    if (next.placement !== placement) {
      const match = placements.find(
        ({ path }) => JSON.stringify(path) === next.placement,
      );
      if (match) session.select(match.path);
      dataRevision++;
      return;
    }
    const differs = (field: string) =>
      JSON.stringify(next[field]) !== JSON.stringify(form.data[field]);
    if (differs("rule")) {
      session.saveRule(next.rule);
      return;
    }
    if (differs("elementTranslations")) {
      session.inspect({ elementTranslations: next.elementTranslations });
      dataRevision++;
      return;
    }
    if (errors?.length) return;
    const fields = form.fields.filter(
      ({ key }) => key !== "rule" && key !== "elementTranslations",
    );
    if (!fields.some(({ key }) => differs(key))) return;
    const values = Object.fromEntries(
      fields.map(({ key }) => [key, next[key]]),
    );
    if (scope) session.inspectSchema(values);
    else session.inspect(values);
  }
</script>

<div bind:this={container}>
  {#each [key] as mountedKey (mountedKey)}
    <JsonForms
      {schema}
      {uischema}
      {data}
      {renderers}
      cells={shadcnCells}
      onchange={(event) => {
        if (mountedKey === key) change(event);
      }}
    />
  {/each}
</div>
