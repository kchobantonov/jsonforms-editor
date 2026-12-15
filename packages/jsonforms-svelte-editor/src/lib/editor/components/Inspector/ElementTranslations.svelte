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

<div class="space-y-4">
  <div class="editor-dialog-field">
    <Label for={id}>{i18n.t("Translation key")}</Label>
    <Input
      {id}
      value={data.key}
      {disabled}
      aria-describedby={id + "-help"}
      onchange={(event) => update({ ...data, key: event.currentTarget.value })}
    />
    <p id={id + "-help"} class="muted">{i18n.t(fieldHelp.i18n)}</p>
  </div>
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
          <div class="editor-dialog-field">
            <Label for={id + field}>{i18n.t(label)}</Label>
            <Input
              id={id + field}
              value={catalog?.[field] ?? ""}
              disabled={disabled || !data.key}
              aria-describedby={id + field + "-help"}
              onchange={(event) =>
                update({
                  ...data,
                  catalogs: {
                    ...data.catalogs,
                    [active]: {
                      ...catalog,
                      [field]: event.currentTarget.value,
                    },
                  },
                })}
            />
            <p id={id + field + "-help"} class="muted">
              {i18n.t(fieldHelp[field])}
            </p>
          </div>
        {/each}
      </Tabs.Content>
    </Tabs.Root>
  {:else}
    <p class="muted">{i18n.t("Add a form language to start translating.")}</p>
  {/if}
</div>
