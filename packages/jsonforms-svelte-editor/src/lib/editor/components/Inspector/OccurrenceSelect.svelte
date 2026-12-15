<script lang="ts">
  import {
    useJsonFormsControl,
    type ControlProps,
  } from "@chobantonov/jsonforms-svelte";
  import * as Select from "@jsonforms-svelte-shadcn-ui/select/index.js";
  import { getContext, untrack } from "svelte";
  import { editorPortalTarget } from "../../portal-context.js";

  const props: ControlProps = $props();
  const binding = untrack(() => useJsonFormsControl(props));
  const target = getContext<() => HTMLElement | undefined>(editorPortalTarget);
  const choices = $derived(binding.control.schema.oneOf ?? []);
  const value = $derived(String(binding.control.data ?? ""));
</script>

{#if binding.control.visible}
  <Select.Root
    type="single"
    {value}
    disabled={!binding.control.enabled || binding.control.readonly}
    onValueChange={(next) => {
      if (next) binding.handleChange(binding.control.path, next);
    }}
  >
    <Select.Trigger aria-label={binding.control.label}
      >{choices.find((choice) => choice.const === value)?.title}</Select.Trigger
    >
    <Select.Content portalProps={{ to: target?.() }}>
      {#each choices as choice (choice.const)}
        <Select.Item value={String(choice.const)} label={choice.title}>
          {choice.title}
        </Select.Item>
      {/each}
    </Select.Content>
  </Select.Root>
{/if}
