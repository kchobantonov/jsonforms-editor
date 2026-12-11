<script lang="ts">
  import ColumnResizeHandle from "../components/Canvas/ColumnResizeHandle.svelte";
  import {
    containerStyle,
    itemSizing,
    resolveGap,
    resolveGridColumns,
    resolveMinItemWidth,
    type LayoutContainerOptions,
  } from "@chobantonov/jsonforms-svelte-renderer-common";
  import type { UISchemaElement } from "@jsonforms/core";
  import {
    previewConfigContext,
    type PreviewConfigProvider,
  } from "../preview-config.js";
  import { object } from "../document/value.js";
  import {
    dndzone,
    dragHandleZone,
    TRIGGERS,
    type DndEvent,
  } from "svelte-dnd-action";
  import { getContext, untrack, type Snippet } from "svelte";
  import type { DragItem } from "./payloads.js";
  import type { EditorSession } from "../document/history-store.svelte.js";
  let {
    session,
    sourceItems,
    targetId,
    group = "elements",
    label,
    handles = false,
    horizontal = false,
    layoutOptions,
    autoAriaDisabled = false,
    children,
  }: {
    session: EditorSession;
    sourceItems: DragItem[];
    targetId?: string;
    group?: string;
    label: string;
    handles?: boolean;
    horizontal?: boolean;
    layoutOptions?: LayoutContainerOptions;
    autoAriaDisabled?: boolean;
    children: Snippet<[DragItem]>;
  } = $props();
  let items = $state.raw<DragItem[]>([]);
  $effect(() => {
    // Rerun on revision changes even when the other inputs have the same value.
    void session.revision;
    items = sourceItems;
  });
  const sized = $derived(horizontal && group === "elements");
  let resizing = $state<{ id: string; columns: number } | undefined>();
  const defaultConfig = getContext<PreviewConfigProvider | undefined>(
    previewConfigContext,
  );
  const config = $derived({ ...defaultConfig?.(), ...session.document.config });
  const grid = $derived(resolveGridColumns(layoutOptions, config));
  const gap = $derived(resolveGap(layoutOptions, config, "row"));
  const container = $derived(containerStyle(layoutOptions, config, "row"));
  const widths = $derived(
    items.map((item) => {
      const options = object(item.node?.options);
      const layout = object(options.layout);
      const span = resizing?.id === item.id ? resizing.columns : layout.span;
      const element = {
        ...item.node,
        options: { ...options, layout: { ...layout, span } },
      };
      const sizing = itemSizing(
        element as UISchemaElement,
        "row",
        grid,
        gap,
        resolveMinItemWidth(layoutOptions, config),
      );
      return {
        ...sizing,
        columns:
          typeof span === "number" && span > 0
            ? Math.min(span, grid)
            : undefined,
        resizable: layout.width === undefined && layout.weight === undefined,
      };
    }),
  );
  const disabled = $derived(
    session.locked ||
      !targetId ||
      (session.dragging
        ? !session.canDrop(session.dragging.payload, targetId)
        : false),
  );
  const options = $derived({
    items,
    autoAriaDisabled,
    type: `${session.dragType}:${group}`,
    dragDisabled: session.locked,
    dropFromOthersDisabled: disabled,
    flipDurationMs: 0,
    dropAnimationDisabled: true,
    useCursorForDetection: true,
    // The library applies this to EVERY eligible zone, not just the hovered
    // target. Keep selection styling distinct; the shadow item marks insertion.
    dropTargetStyle: {},
  });
  const action = untrack(() => (handles ? dragHandleZone : dndzone));
  function consider(event: CustomEvent<DndEvent<DragItem>>) {
    event.stopPropagation();
    const { items: next, info } = event.detail;
    if (info.trigger === TRIGGERS.DRAG_STARTED)
      session.dragging = next.find((item) => item.id === info.id);
    if (info.trigger === TRIGGERS.DRAG_STOPPED) session.dragging = undefined;
    items = next;
  }
  function finalize(event: CustomEvent<DndEvent<DragItem>>) {
    event.stopPropagation();
    const { items: next, info } = event.detail;
    items = next;
    const index = next.findIndex((item) => item.id === info.id);
    const item = next[index];
    if (
      targetId &&
      item &&
      (info.trigger === TRIGGERS.DROPPED_INTO_ZONE ||
        info.trigger === TRIGGERS.DRAG_STOPPED)
    )
      session.finalizeDrop(item.payload, targetId, index);
    if (info.trigger !== TRIGGERS.DROPPED_INTO_ANOTHER)
      session.dragging = undefined;
    items = sourceItems;
  }
</script>

<div
  class="drag-zone"
  class:horizontal
  style:gap={sized ? container.gap : undefined}
  style:flex-wrap={sized ? container.flexWrap : undefined}
  style:align-items={sized ? container.alignItems : undefined}
  style:justify-content={sized ? container.justifyContent : undefined}
  use:action={options}
  onconsider={consider}
  onfinalize={finalize}
  aria-label={label}
  data-drop-target={targetId}
>
  {#each items as item, index (item.id)}<div
      class="drag-item"
      style:flex={sized ? widths[index]?.style.flex : undefined}
      style:width={sized ? widths[index]?.style.width : undefined}
      style:height={sized ? widths[index]?.style.height : undefined}
      style:min-width={sized ? widths[index]?.style.minWidth : undefined}
      style:max-width={sized ? widths[index]?.style.maxWidth : undefined}
      style:min-height={sized ? widths[index]?.style.minHeight : undefined}
      style:max-height={sized ? widths[index]?.style.maxHeight : undefined}
      data-columns={sized ? widths[index]?.columns : undefined}
      title={sized ? widths[index]?.diagnostics.join(" ") : undefined}
      data-is-dnd-shadow-item-hint={item.isDndShadowItem || undefined}
      aria-label={item.label}
      aria-disabled={session.locked}
    >
      {#if item.isDndShadowItem}<div class="drag-placeholder">
          {item.label}
        </div>{:else}{@render children(item)}
        {#if sized && targetId && item.node && widths[index].resizable}
          <ColumnResizeHandle
            {session}
            elementId={item.id}
            label={String(item.node.label ?? item.node.scope ?? item.label)}
            columns={widths[index].columns}
            {grid}
            onpreview={(columns) =>
              (resizing =
                columns === undefined ? undefined : { id: item.id, columns })}
          />
        {/if}
      {/if}
    </div>{/each}
</div>
