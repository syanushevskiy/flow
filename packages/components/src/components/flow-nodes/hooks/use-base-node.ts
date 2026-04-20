import { useEffect, useRef, useState } from "react";
import type { FlowMode, RingType } from "com.db.tws.xsight.flow.core";
import { useNodeActions } from "../node-action-context";
import { RING_GAP } from "../status-ring";
import type { RingStatus } from "../status-ring";

export interface UseBaseNodeOptions {
  nodeId: string;
  mode?: FlowMode;
  ringStatus?: RingStatus;
  ringType?: RingType;
}

export function useBaseNode({ nodeId, mode, ringStatus, ringType }: UseBaseNodeOptions) {
  const ctx = useNodeActions();
  const resolvedMode: FlowMode = mode ?? ctx.mode ?? "read";
  // Per-node prop overrides the global config value from FlowConfig.
  const resolvedRingType: RingType | undefined = ringType ?? ctx.ringType;
  const innerRef = useRef<HTMLDivElement>(null);
  const [nodeHeight, setNodeHeight] = useState(100);

  useEffect(() => {
    const el = innerRef.current;
    if (!el || !ringStatus) return;
    const obs = new ResizeObserver(([entry]) => {
      setNodeHeight(entry.contentRect.height);
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [ringStatus]);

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
    nodeHeight,
    resolvedMode,
    resolvedRingType,
    handleOffset: ringStatus && resolvedRingType !== "inset" ? RING_GAP : 0,
    onClose: bind(ctx.onClose),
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
    isEditingSubtitle: ctx.editingNodeId === nodeId && ctx.editingField === "subtitle",
    onTitleDoubleClick: isEditMode ? () => ctx.onTitleDoubleClick?.(nodeId) : undefined,
    onSubtitleDoubleClick: isEditMode ? () => ctx.onSubtitleDoubleClick?.(nodeId) : undefined,
  };
}
