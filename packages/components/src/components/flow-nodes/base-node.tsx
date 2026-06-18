import { forwardRef, type ReactNode } from "react";
import { type VariantProps } from "class-variance-authority";
import type { FlowMode, FlowNodeAction } from "com.db.tws.xsight.flow.api";
import { StatusRing, type RingStatus, type RingType, type RingWaveData } from "./status-ring";
import { NodePrimitive, baseNodeVariants } from "./node-primitive";
import { NodeFold } from "./node-fold";
import { NodeHeader } from "./node-header";
import { NodeStatusTag } from "./node-status-tag";
import { NodeActions } from "./node-actions";
import { NodeAppendix, type AppendixPosition } from "./node-appendix";
import { NodeAppendixList } from "./node-appendix-list";
import { NodeAppendixToggle } from "./node-appendix-toggle";
import { extractAppendixEntries } from "./node-appendix.utils";
import { useAppendix, resolveAppendixPosition } from "./appendix-context";
import { useHandleOrientation } from "./handle-orientation-context";
import { composeRefs } from "../../lib/compose-refs";
import { cn } from "../../lib/cn";
import { useBaseNode } from "./hooks/use-base-node";

export type { RingStatus, RingType, RingWaveData } from "./status-ring";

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
  /**
   * Per-instance ring placement override. Optional — when omitted, falls
   * back to the global value provided by `useNodeActions().ringType`
   * (driven by `FlowConfig` / `uiPrefsState`), defaulting to `"outer"`.
   * Most consumers should leave this unset; pass it only when overriding
   * the global decision for a specific node.
   */
  ringType?: RingType;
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
  /**
   * Optional explicit content for the {@link NodeAppendix} attached to this node.
   * When omitted, BaseNode auto-derives appendix rows from `data` (entries that
   * match {@link AppendixEntry}) and falls back to the node `title` when there
   * are no structured rows.
   */
  appendix?: ReactNode;
  /**
   * Override the auto-resolved appendix side. Default = perpendicular to
   * the current layout direction (horizontal layout → `"bottom"`,
   * vertical → `"right"`).
   */
  appendixPosition?: AppendixPosition;
  /**
   * Node data forwarded from React Flow. Used by BaseNode to auto-detect
   * appendix entries via {@link extractAppendixEntries}. Other consumers may
   * inspect arbitrary keys; the appendix detection ignores fields it doesn't
   * recognise.
   */
  data?: unknown;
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
      ringType,
      title,
      subtitle,
      actions: actionSlot,
      customActions,
      statusLabel,
      icon,
      variant,
      mode,
      appendix,
      appendixPosition,
      data,
    },
    ref,
  ) => {
    const appendixCtx = useAppendix();
    const orientation = useHandleOrientation();
    const resolvedAppendixPosition: AppendixPosition =
      appendixPosition ??
      resolveAppendixPosition(orientation.axis === "x" ? "horizontal" : "vertical");
    const appendixEntries = extractAppendixEntries(data);
    const appendixContent: ReactNode =
      appendix !== undefined ? (
        appendix
      ) : appendixEntries.length > 0 ? (
        <NodeAppendixList entries={appendixEntries} />
      ) : title ? (
        title
      ) : null;
    const appendixEnabledForNode = appendixCtx.enabledFor(nodeId);
    const {
      innerRef,
      nodeHeight,
      resolvedMode,
      resolvedRingType,
      handleOffset,
      onClose,
      onSettingsClick,
      onLinkStageClick,
      onDisplayClick,
      onSubmitClick,
      onMonitorClick,
      onActionClick,
      onTitleChange,
      onSubtitleChange,
      onEditBlur,
      isEditingTitle,
      isEditingSubtitle,
      onTitleDoubleClick,
      onSubtitleDoubleClick,
    } = useBaseNode({ nodeId, mode, ringStatus, ringType });

    return (
      <NodePrimitive
        ref={composeRefs(ref, innerRef)}
        nodeId={nodeId}
        variant={variant}
        className={cn(
          // `group/node` lets the per-node appendix toggle reveal on node
          // hover via `group-hover/node:` without affecting any other group.
          "group/node",
          className,
          // A side appendix or an outer (non-inset) ring renders beyond the
          // node box, so it must not be clipped.
          (appendixEnabledForNode || (ringStatus && resolvedRingType !== "inset")) &&
            "overflow-visible",
        )}
        selected={selected}
        showSourceHandle={showSourceHandle}
        showTargetHandle={showTargetHandle}
        handleOffset={handleOffset}
        data-status={ringStatus}
      >
        {ringStatus && (
          <StatusRing
            status={ringStatus}
            height={nodeHeight}
            ringWave={ringWave}
            variant={resolvedRingType}
          />
        )}

        <NodeFold onClose={onClose} />

        {/* Per-node appendix toggle in the top-left corner (opposite the NodeFold
            close). Rendered only when the node actually has appendix content to
            reveal — no point offering a toggle that would show nothing — and
            nothing at all in read-only contexts (AppendixContext without
            onToggle). It stays dim until the node is hovered/focused or
            selected. */}
        {appendixContent !== null && (
          <div className="absolute left-1 top-1 z-10">
            <NodeAppendixToggle nodeId={nodeId} className={selected ? "opacity-100" : undefined} />
          </div>
        )}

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

        {appendixEnabledForNode && appendixContent !== null && (
          <NodeAppendix position={resolvedAppendixPosition}>{appendixContent}</NodeAppendix>
        )}
      </NodePrimitive>
    );
  },
);

BaseNode.displayName = "BaseNode";
