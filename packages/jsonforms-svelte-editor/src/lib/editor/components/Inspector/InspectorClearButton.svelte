<script lang="ts">
  import X from "@lucide/svelte/icons/x";
  import { useInputClearButton } from "@chobantonov/jsonforms-svelte-renderer-common";
  import Button from "@jsonforms-svelte-shadcn-ui/button/button.svelte";
  import { useEditorI18n } from "../../i18n/context.js";

  let {
    inputId,
    placement = "input",
    onclick,
  }: {
    inputId: string;
    placement?: "input" | "textarea" | "select";
    onclick: () => void;
  } = $props();

  let button = $state<HTMLButtonElement | null>(null);
  const i18n = useEditorI18n();
  const clear = useInputClearButton(() => ({
    label: i18n.t("Clear value"),
    disabled: false,
    onclick() {
      const root = button?.getRootNode() as Document | ShadowRoot | undefined;
      onclick();
      root?.getElementById(inputId)?.focus();
    },
  }));
</script>

<Button
  bind:ref={button}
  type="button"
  variant="ghost"
  size="icon-xs"
  class={[
    "pointer-events-none absolute opacity-0 transition-opacity group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 pointer-coarse:pointer-events-auto pointer-coarse:opacity-100",
    placement === "textarea" ? "end-1 top-2" : "inset-y-0 my-auto",
    placement === "select" ? "end-7" : "end-1",
  ]}
  {...clear.attributes}
>
  <X class="size-4" />
</Button>
