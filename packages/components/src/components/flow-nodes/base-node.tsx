import { forwardRef, useEffect, useRef, useState, type ReactNode } from "react";
import { type VariantProps } from "class-variance-authority";
import type { FlowMode, FlowNodeAction } from "com.db.tws.xsight.flow.core";
import { RING_GAP, StatusRing, type RingStatus, type RingWaveData } from "./status-ring";
import { useNodeActions } from "./node-action-context";
import { NodePrimitive, baseNodeVariants } from "./node-primitive";
import { NodeFold } from "./node-fold";
import { NodeHeader } from "./node-header";
import { NodeStatusTag } from "./node-status-tag";
import { NodeActions } from "./node-actions";
import { composeRefs } from "../../lib/compose-refs";

export type { RingStatus, RingWaveData } from "./status-ring";

export interface BaseNodeProps {
  /** Unique node identifier used for action callbacks. */
  nodeId: string;
  /** Content rendered inside the node body slot. */
  children?: ReactNode;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** Whether the node is currently selected in the flow. */
  selected?: boolean;
  /** Show the right-side source handle. */
  showSourceHandle?: boolean;
  /** Show the left-side target handle. */
  showTargetHandle?: boolean;
  /** Enables the coloured status ring around the node. */
  ringStatus?: RingStatus;
  /** Animated wave data for the status ring (e.g. running progress). */
  ringWave?: RingWaveData;
  /** Primary label displayed in the node header. */
  title?: string;
  /** Secondary label displayed below the title. */
  subtitle?: string;
  /** Custom footer content — replaces the default Settings / Link stage buttons when provided. */
  actions?: ReactNode;
  /** Structured actions array. When provided, replaces mode-based buttons in the footer. */
  customActions?: FlowNodeAction[];
  /** Override the default status tag label (e.g. "Completed", "Failed"). */
  statusLabel?: string;
  /** Optional icon rendered to the left of the title in the node header. */
  icon?: ReactNode;
  /** Visual variant controlling the node's border accent. */
  variant?: VariantProps<typeof baseNodeVariants>["variant"];
  /** Operating mode that determines which action buttons are displayed (default `"read"`). */
  mode?: FlowMode;
}

/**
 * Fully-composed flow node that assembles {@link NodePrimitive} with fold corner,
 * header, status ring, status tag, and action footer.
 *
 * Reads callbacks from {@link NodeActionContext} automatically.
 * For a minimal shell without any opinionated content, use {@link NodePrimitive} directly.
 */
export const BaseNode = forwardRef<HTMLDivElement, BaseNodeProps>(
  (
    {
      nodeId,
      children,
      className,
      selected = false,
      showSourceHandle = true,
      showTargetHandle = true,
      ringStatus,
      ringWave,
      title,
      subtitle,
      actions: actionSlot,
      customActions,
      statusLabel,
      icon,
      variant,
      mode,
    },
    ref,
  ) => {
    const actions = useNodeActions();
    const resolvedMode: FlowMode = mode ?? actions.mode ?? "read";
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

    // Derive action bindings from context
    const onClose = actions.onClose ? () => actions.onClose!(nodeId) : undefined;
    const onSettingsClick = actions.onSettingsClick
      ? () => actions.onSettingsClick!(nodeId)
      : undefined;
    const onLinkStageClick = actions.onLinkStageClick
      ? () => actions.onLinkStageClick!(nodeId)
      : undefined;
    const onDisplayClick = actions.onDisplayClick
      ? () => actions.onDisplayClick!(nodeId)
      : undefined;
    const onSubmitClick = actions.onSubmitClick ? () => actions.onSubmitClick!(nodeId) : undefined;
    const onMonitorClick = actions.onMonitorClick
      ? () => actions.onMonitorClick!(nodeId)
      : undefined;
    const onActionClick = actions.onActionClick
      ? (actionId: string) => actions.onActionClick!(nodeId, actionId)
      : undefined;
    const isEditingTitle = actions.editingNodeId === nodeId && actions.editingField === "title";
    const isEditingSubtitle =
      actions.editingNodeId === nodeId && actions.editingField === "subtitle";
    const isEditMode = resolvedMode === "edit";
    const onTitleDoubleClick = isEditMode ? () => actions.onTitleDoubleClick?.(nodeId) : undefined;
    const onSubtitleDoubleClick = isEditMode
      ? () => actions.onSubtitleDoubleClick?.(nodeId)
      : undefined;
    const onTitleChange = actions.onTitleChange
      ? (v: string) => actions.onTitleChange!(nodeId, v)
      : undefined;
    const onSubtitleChange = actions.onSubtitleChange
      ? (v: string) => actions.onSubtitleChange!(nodeId, v)
      : undefined;
    const onEditBlur = actions.onEditBlur;

    return (
      <NodePrimitive
        ref={composeRefs(ref, innerRef)}
        nodeId={nodeId}
        variant={variant}
        className={className}
        selected={selected}
        showSourceHandle={showSourceHandle}
        showTargetHandle={showTargetHandle}
        handleOffset={ringStatus ? RING_GAP : 0}
        style={ringStatus ? { overflow: "visible" } : undefined}
        data-status={ringStatus}
      >
        {ringStatus && <StatusRing status={ringStatus} height={nodeHeight} ringWave={ringWave} />}

        <NodeFold onClose={onClose} />

        {title && (
          <NodeHeader
            title={title}
            subtitle={subtitle}
            icon={icon}
            isEditingTitle={isEditingTitle}
            isEditingSubtitle={isEditingSubtitle}
            onTitleDoubleClick={onTitleDoubleClick}
            onSubtitleDoubleClick={onSubtitleDoubleClick}
            onTitleChange={onTitleChange}
            onSubtitleChange={onSubtitleChange}
            onEditBlur={onEditBlur}
          />
        )}

        {children && <div className="px-3 py-2">{children}</div>}

        {ringStatus && <NodeStatusTag status={ringStatus} label={statusLabel} />}

        {actionSlot !== undefined ? (
          actionSlot && (
            <div className="flex items-center justify-between border-t px-3 py-2">{actionSlot}</div>
          )
        ) : (
          <NodeActions
            mode={resolvedMode}
            onSettingsClick={onSettingsClick}
            onLinkStageClick={onLinkStageClick}
            onDisplayClick={onDisplayClick}
            onSubmitClick={onSubmitClick}
            onMonitorClick={onMonitorClick}
            customActions={customActions}
            onActionClick={onActionClick}
          />
        )}
      </NodePrimitive>
    );
  },
);

BaseNode.displayName = "BaseNode";
