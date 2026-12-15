<script lang="ts">
  import { useEditorI18n } from "../../i18n/context.js";
  import Inspector from "./Inspector.svelte";
  import type { EditorSession } from "../../document/history-store.svelte.js";

  let { session, mode = "system" }: { session: EditorSession; mode?: string } =
    $props();
  const i18n = useEditorI18n();
</script>

<aside aria-label={i18n.t("Properties")}>
  <Inspector {session} {mode} />
</aside>
