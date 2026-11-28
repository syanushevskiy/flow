import type { FlowMode, RingType } from "com.db.tws.xsight.flow.api";
import { useNodeActions } from "../node-action-context";
import { getNodeRingGeometry } from "../node-ring.utils";
import { useNodeBox } from "./use-node-box";
import type { RingStatus } from "../status-ring";

export interface UseBaseNodeOptions {
  nodeId: string;
  mode?: FlowMode;
  ringStatus?: RingStatus;
  /**
   * Per-instance override for the status ring style. When omitted, the
   * global value from `useNodeActions().ringType` (driven by `FlowConfig`
   * / `uiPrefsState`) is used, defaulting to `"outer"` if unset. The
   * registry-instantiated node types (`RunningNode`, `RunningInsetNode`,
   * etc.) do not pass this prop; only callers using `BaseNode` directly
   * (e.g. tests, custom node types) should set it.
   */
  ringType?: RingType;
}

export function useBaseNode({ nodeId, mode, ringStatus, ringType }: UseBaseNodeOptions) {
  const ctx = useNodeActions();
  const resolvedMode: FlowMode = mode ?? ctx.mode ?? "read";
  const resolvedRingType: RingType = ringType ?? ctx.ringType ?? "outer";
  const ringGeometry = getNodeRingGeometry(ringStatus ? resolvedRingType : null);
  // The ring is sized from the body it surrounds; no ring, nothing to measure.
  const { ref: innerRef, box } = useNodeBox(ringStatus !== undefined);

  // Bind context callbacks to this node's id.
  // The wrapper discards extra args (e.g. DOM events) to keep the call signature clean.
  const bind = (fn: ((nodeId: string) => void) | undefined): (() => void) | undefined =>
    fn ? () => fn(nodeId) : undefined;

  const bindArg = <A>(
    fn: ((nodeId: string, arg: A) => void) | undefined,
  ): ((arg: A) => void) | undefined => (fn ? (arg: A) => fn(nodeId, arg) : undefined);

  const isEditMode = resolvedMode === "edit";

  return {
    innerRef,
    nodeHeight: box.height,
    nodeBorder: box.border,
    resolvedMode,
    resolvedRingType,
    handleOffset: ringGeometry.handleOffset,
    onClose: bind(ctx.onClose),
    onContextSelect: bindArg(ctx.onContextSelect),
    onContextsOpenClick: bind(ctx.onContextsOpenClick),
    onSettingsClick: bind(ctx.onSettingsClick),
    onLinkStageClick: bind(ctx.onLinkStageClick),
    onDisplayClick: bind(ctx.onDisplayClick),
    onSubmitClick: bind(ctx.onSubmitClick),
    onMonitorClick: bind(ctx.onMonitorClick),
    onActionClick: bindArg(ctx.onActionClick),
    onTitleChange: bindArg(ctx.onTitleChange),
    onSubtitleChange: bindArg(ctx.onSubtitleChange),
    onEditBlur: ctx.onEditBlur,
    isEditingTitle: ctx.editingNodeId === nodeId && ctx.editingField === "title",
    isEditingSubtitle: ctx.editingNodeId === nodeId && ctx.editingField === "subTitle",
    onTitleDoubleClick: isEditMode ? () => ctx.onTitleDoubleClick?.(nodeId) : undefined,
    onSubtitleDoubleClick: isEditMode ? () => ctx.onSubtitleDoubleClick?.(nodeId) : undefined,
  };
}
