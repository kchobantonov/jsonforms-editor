<script lang="ts">
  let history = $state({ canUndo: false, canRedo: false });
  export function setHistory(value: typeof history) {
    history = value;
  }
  import DiscardDialog from "./DiscardDialog.svelte";
  let dialog: DiscardDialog;
  export function confirmDiscard(message: string) {
    return dialog.confirm(message);
  }
  import Button from "@jsonforms-svelte-shadcn-ui/button/button.svelte";
  import { untrack } from "svelte";
  import { createTheme } from "../../../packages/jsonforms-svelte-editor/src/lib/editor/theme/theme-context.svelte.js";
  let {
    exampleGroups,
    initialMode,
    initialLocale,
  }: {
    exampleGroups: {
      label: string;
      options: { id: string; label: string }[];
    }[];
    initialMode: string;
    initialLocale: string;
  } = $props();
  let mode = $state(untrack(() => initialMode));
  const theme = createTheme(() => mode);
  import {
    NativeSelect,
    NativeSelectOptGroup,
    NativeSelectOption,
  } from "@jsonforms-svelte-shadcn-ui/native-select/index.js";
</script>

<header class="editor demo-toolbar" data-mode={mode} class:dark={theme.dark}>
  <h1>Editor demo</h1>
  <Button id="undo" variant="outline" disabled={!history.canUndo}>Undo</Button>
  <Button id="redo" variant="outline" disabled={!history.canRedo}>Redo</Button>
  <Button id="new-form" variant="outline">New form</Button>
  <label>
    Example
    <NativeSelect
      id="example"
      aria-label="Example"
      class="max-w-[min(24rem,60vw)]"
    >
      <NativeSelectOption value="new">New form (blank)</NativeSelectOption>
      {#each exampleGroups as group (group.label)}
        <NativeSelectOptGroup label={group.label}>
          {#each group.options as option (option.id)}
            <NativeSelectOption value={option.id}
              >{option.label}</NativeSelectOption
            >
          {/each}
        </NativeSelectOptGroup>
      {/each}
    </NativeSelect>
  </label>
  <label
    >Integration<NativeSelect id="integration" value="native"
      ><NativeSelectOption value="webcomponent"
        >Web component</NativeSelectOption
      ><NativeSelectOption value="native">Native Svelte</NativeSelectOption
      ></NativeSelect
    ></label
  >
  <label
    >Appearance<NativeSelect id="mode" bind:value={mode}
      ><NativeSelectOption value="system">System</NativeSelectOption
      ><NativeSelectOption value="light">Light</NativeSelectOption
      ><NativeSelectOption value="dark">Dark</NativeSelectOption></NativeSelect
    ></label
  >
  <label
    >Editor language<NativeSelect id="editor-locale" value={initialLocale}
      ><NativeSelectOption value="en">English</NativeSelectOption
      ><NativeSelectOption value="bg">Български</NativeSelectOption
      ></NativeSelect
    ></label
  >
  <DiscardDialog bind:this={dialog} target=".demo-toolbar" />
</header>
