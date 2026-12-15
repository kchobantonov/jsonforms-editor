<script lang="ts">
  import {
    useJsonFormsControl,
    type ControlProps,
  } from "@chobantonov/jsonforms-svelte";
  import * as Select from "@jsonforms-svelte-shadcn-ui/select/index.js";
  import * as Field from "@jsonforms-svelte-shadcn-ui/field/index.js";
  import { getContext, untrack } from "svelte";
  import { editorPortalTarget } from "../../portal-context.js";
  import { useEditorI18n } from "../../i18n/context.js";
  import InspectorClearButton from "./InspectorClearButton.svelte";
  const props: ControlProps = $props();
  const binding = untrack(() => useJsonFormsControl(props));
  const i18n = useEditorI18n();
  const target = getContext<() => HTMLElement | undefined>(editorPortalTarget);
  const id = $props.id();
  const types = [
    "string",
    "number",
    "integer",
    "boolean",
    "object",
    "array",
    "null",
  ];
  const arrayValue = $derived(
    binding.control.schema.type === "array" ||
      (Array.isArray(binding.control.schema.type) &&
        binding.control.schema.type.includes("array")),
  );
  const stringValue = $derived(
    binding.control.schema.type === "string" ||
      (Array.isArray(binding.control.schema.type) &&
        binding.control.schema.type.includes("string")),
  );
  const multiple = $derived(
    binding.control.uischema.options?.multiple ?? arrayValue,
  );
  const selected = $derived(
    Array.isArray(binding.control.data)
      ? binding.control.data
      : typeof binding.control.data === "string"
        ? [binding.control.data]
        : [],
  );
  const disabled = $derived(
    !binding.control.enabled || binding.control.readonly,
  );
  const clearable = $derived(
    !disabled && binding.control.uischema.options?.clearable !== false,
  );
  function update(values: string[]) {
    if (!values.length || disabled) return;
    binding.handleChange(
      binding.control.path,
      arrayValue && (values.length > 1 || !stringValue) ? values : values[0],
    );
  }
</script>

{#snippet contents(label: string)}
  <Select.Trigger
    {id}
    class="w-full"
    aria-label={binding.control.label || i18n.t("Type")}
    aria-invalid={!!binding.control.errors}
  >
    <span class={clearable ? "me-7 truncate" : "truncate"}>
      {label || i18n.t("Select a type")}
    </span>
  </Select.Trigger>
  <Select.Content portalProps={{ to: target?.() }}>
    {#each types as type}<Select.Item value={type} label={type}
        >{type}</Select.Item
      >{/each}
  </Select.Content>
{/snippet}

{#if binding.control.visible}
  <Field.Field
    class="schema-type-editor"
    data-invalid={!!binding.control.errors}
  >
    <Field.Label for={id}>{binding.control.label || i18n.t("Type")}</Field.Label
    >
    <div class="group relative">
      {#if multiple && arrayValue}
        <Select.Root
          type="multiple"
          value={selected}
          onValueChange={update}
          {disabled}
        >
          {@render contents(selected.join(" | "))}
        </Select.Root>
      {:else}
        <Select.Root
          type="single"
          value={selected[0] ?? ""}
          onValueChange={(value) => update(value ? [value] : [])}
          {disabled}
        >
          {@render contents(selected[0] ?? "")}
        </Select.Root>
      {/if}
      {#if clearable && selected.length}
        <InspectorClearButton
          inputId={id}
          placement="select"
          onclick={() => binding.handleChange(binding.control.path, undefined)}
        />
      {/if}
    </div>
    {#if binding.control.description}<p class="muted">
        {binding.control.description}
      </p>{/if}
    {#if binding.control.errors}<p role="alert">
        {binding.control.errors}
      </p>{/if}
  </Field.Field>
{/if}
