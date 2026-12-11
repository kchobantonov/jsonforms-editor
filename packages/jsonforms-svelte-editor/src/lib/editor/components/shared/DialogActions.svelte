<script lang="ts">
  import * as Dialog from "@jsonforms-svelte-shadcn-ui/dialog/index.js";
  import Button from "@jsonforms-svelte-shadcn-ui/button/button.svelte";
  import { useEditorI18n } from "../../i18n/context.js";
  let {
    error,
    locked,
    submitLabel,
    oncancel,
  }: {
    error: string;
    locked: boolean;
    submitLabel: string;
    oncancel: () => void;
  } = $props();
  const i18n = useEditorI18n();
</script>

{#if error}<p role="alert">{error}</p>{/if}
<Dialog.Footer>
  <Button type="button" variant="outline" onclick={oncancel}
    >{i18n.t("Cancel")}</Button
  >
  <Button type="submit" disabled={locked}>{submitLabel}</Button>
</Dialog.Footer>
