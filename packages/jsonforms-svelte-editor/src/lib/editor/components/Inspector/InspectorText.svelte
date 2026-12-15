<script lang="ts">
  import type { UISchemaElement } from "@jsonforms/core";
  import PanelHeading from "../workspace/PanelHeading.svelte";

  let { uischema }: { uischema: UISchemaElement & { label: string } } =
    $props();
</script>

{#if uischema.options?.variant === "panel-heading"}
  <PanelHeading title={uischema.label} />
{:else if uischema.options?.variant === "heading"}
  <h2>{uischema.label}</h2>
{:else}
  <p class:muted={uischema.options?.variant === "hint"}>{uischema.label}</p>
{/if}
