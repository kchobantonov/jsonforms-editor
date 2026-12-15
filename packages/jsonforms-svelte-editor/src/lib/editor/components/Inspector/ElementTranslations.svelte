<script lang="ts">
  import {
    useJsonFormsControl,
    type ControlProps,
  } from "@chobantonov/jsonforms-svelte";
  import { untrack } from "svelte";
  import * as Tabs from "@jsonforms-svelte-shadcn-ui/tabs/index.js";
  import Input from "@jsonforms-svelte-shadcn-ui/input/input.svelte";
  import Label from "@jsonforms-svelte-shadcn-ui/label/label.svelte";
  import { useEditorI18n } from "../../i18n/context.js";
  import { fieldHelp } from "../../inspector/help.js";
  import InspectorClearButton from "./InspectorClearButton.svelte";
  import type {
    projectElementTranslations,
    translationFields,
  } from "../../inspector/translations.js";

  const props: ControlProps = $props();
  const binding = untrack(() => useJsonFormsControl(props));
  const i18n = useEditorI18n();
  const id = $props.id();
  let selected = $state("");
  const data = $derived(
    binding.control.data as ReturnType<typeof projectElementTranslations>,
  );
  const locales = $derived(Object.keys(data.catalogs));
  const fields = $derived(
    props.uischema.options?.fields as ReturnType<typeof translationFields>,
  );
  const active = $derived(
    locales.includes(selected) ? selected : i18n.formLocale,
  );
  const disabled = $derived(
    !binding.control.enabled || binding.control.readonly,
  );

  function update(next: typeof data) {
    binding.handleChange(binding.control.path, next);
  }
</script>

{#snippet fieldInput(
  inputId: string,
  label: string,
  help: string,
  value: string,
  locked: boolean,
  change: (value: string) => void,
)}
  {@const clearable = !locked && props.uischema.options?.clearable !== false}
  <div class="editor-dialog-field">
    <Label for={inputId}>{i18n.t(label)}</Label>
    <div class="group relative">
      <Input
        id={inputId}
        {value}
        disabled={locked}
        class={clearable ? "pe-10" : undefined}
        aria-describedby={inputId + "-help"}
        onchange={(event) => change(event.currentTarget.value)}
      />
      {#if clearable && value.length}
        <InspectorClearButton {inputId} onclick={() => change("")} />
      {/if}
    </div>
    <p id={inputId + "-help"} class="muted">{i18n.t(help)}</p>
  </div>
{/snippet}

<div class="space-y-4">
  {@render fieldInput(
    id,
    "Translation key",
    fieldHelp.i18n,
    data.key,
    disabled,
    (key) => update({ ...data, key }),
  )}
  {#if locales.length}
    <Tabs.Root value={active} onValueChange={(value) => (selected = value)}>
      <Tabs.List
        aria-label={i18n.t("Form languages")}
        class="h-auto max-w-full flex-wrap"
      >
        {#each locales as locale (locale)}
          <Tabs.Trigger value={locale}>{locale}</Tabs.Trigger>
        {/each}
      </Tabs.List>
      <Tabs.Content value={active} class="space-y-4 pt-2">
        {#each fields as [field, , label] (field)}
          {@const catalog = data.catalogs[active]}
          {@render fieldInput(
            id + field,
            label,
            fieldHelp[field],
            catalog?.[field] ?? "",
            disabled || !data.key,
            (value) =>
              update({
                ...data,
                catalogs: {
                  ...data.catalogs,
                  [active]: { ...catalog, [field]: value },
                },
              }),
          )}
        {/each}
      </Tabs.Content>
    </Tabs.Root>
  {:else}
    <p class="muted">{i18n.t("Add a form language to start translating.")}</p>
  {/if}
</div>
