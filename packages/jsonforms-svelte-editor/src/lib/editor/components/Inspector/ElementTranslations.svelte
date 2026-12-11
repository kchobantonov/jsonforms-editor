<script lang="ts">
  import ChevronDown from "@lucide/svelte/icons/chevron-down";
  import * as Collapsible from "@jsonforms-svelte-shadcn-ui/collapsible/index.js";
  import * as Tabs from "@jsonforms-svelte-shadcn-ui/tabs/index.js";
  import Input from "@jsonforms-svelte-shadcn-ui/input/input.svelte";
  import Label from "@jsonforms-svelte-shadcn-ui/label/label.svelte";
  import { useEditorI18n } from "../../i18n/context.js";
  import { formLanguages } from "../../i18n/form-languages.js";
  import { fieldHelp } from "../../inspector/help.js";
  import {
    translationFields,
    translationValue,
  } from "../../inspector/translations.js";
  import type { Document, Node } from "../../document/commands/index.js";

  let {
    document,
    node,
    locked,
    onchange,
  }: {
    document: Document;
    node: Node;
    locked: boolean;
    onchange: (data: Record<string, unknown>) => void;
  } = $props();
  const i18n = useEditorI18n();
  const id = $props.id();
  let selected = $state("");
  const locales = $derived(formLanguages(document.translations));
  const active = $derived(
    locales.includes(selected) ? selected : i18n.formLocale,
  );
  const prefix = $derived(typeof node.i18n === "string" ? node.i18n : "");
</script>

<Collapsible.Root class="mt-3 rounded-xl border p-4">
  <Collapsible.Trigger
    class="flex w-full items-center justify-between font-semibold"
  >
    {i18n.t("Translations")}
    <ChevronDown size={16} />
  </Collapsible.Trigger>
  <Collapsible.Content class="space-y-4 pt-4">
    <div class="editor-dialog-field">
      <Label for={id}>{i18n.t("Translation key")}</Label>
      <Input
        {id}
        value={prefix}
        disabled={locked}
        aria-describedby={id + "-help"}
        onchange={(event) => onchange({ i18n: event.currentTarget.value })}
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
          {#each translationFields(node.type) as [field, suffix, label] (field)}
            {@const value = prefix
              ? translationValue(document, active, `${prefix}.${suffix}`)
              : undefined}
            <div class="editor-dialog-field">
              <Label for={id + field}>{i18n.t(label)}</Label>
              <Input
                id={id + field}
                value={typeof value === "string" ? value : ""}
                disabled={locked || !prefix}
                aria-describedby={id + field + "-help"}
                onchange={(event) =>
                  onchange({
                    i18n: prefix,
                    translationLocale: active,
                    [field]: event.currentTarget.value,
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
  </Collapsible.Content>
</Collapsible.Root>
