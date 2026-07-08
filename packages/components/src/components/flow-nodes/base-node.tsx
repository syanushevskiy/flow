import { forwardRef, type ReactNode } from "react";
import { NodeToolbar, Position } from "@xyflow/react";
import { type VariantProps } from "class-variance-authority";
import type { FlowMode, FlowNodeAction, NodeExecution } from "com.db.tws.xsight.flow.api";
import { StatusRing, type RingStatus, type RingType, type RingWaveData } from "./status-ring";
import { NodePrimitive, baseNodeVariants } from "./node-primitive";
import { NodeFold } from "./node-fold";
import { NodeHeader } from "./node-header";
import { NodeStatusTag, statusTagVariants } from "./node-status-tag";
import { NodeActions } from "./node-actions";
import { NodeAppendix, type AppendixPosition } from "./node-appendix";
import { NodeAppendixList } from "./node-appendix-list";
import { NodeAppendixToggle } from "./node-appendix-toggle";
import { appendixEntriesFromForm } from "./node-appendix.utils";
import { NodeContextChip } from "./node-context-chip";
import { NodeContextPreview } from "./node-context-preview";
import { useAppendix, resolveAppendixPosition } from "./appendix-context";
import { useHandleOrientation } from "./handle-orientation-context";
import { composeRefs } from "../../lib/compose-refs";
import { cn } from "../../lib/cn";
import { useBaseNode } from "./hooks/use-base-node";
import { useExecutionOverlay } from "./hooks/use-execution-overlay";
import { useStatusTransition } from "./hooks/use-status-transition";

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
   * When omitted, BaseNode auto-derives appendix rows from the node's rjsf
   * `form` (via {@link appendixEntriesFromForm}, read off `data.form`) and
   * falls back to the node `title` when there are no rows.
   */
  appendix?: ReactNode;
  /**
   * Override the auto-resolved appendix side. Default = perpendicular to
   * the current layout direction (horizontal layout → `"bottom"`,
   * vertical → `"right"`).
   */
  appendixPosition?: AppendixPosition;
  /**
   * Render data forwarded from React Flow (see `NodeRenderData`). BaseNode
   * reads `data.form` to auto-derive appendix entries via
   * {@link appendixEntriesFromForm}.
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
    const bag = (data ?? {}) as {
      form?: unknown;
      execution?: NodeExecution;
      contextDisplay?: unknown;
      dimmed?: boolean;
    };
    const appendixEntries = appendixEntriesFromForm(bag.form);

    // ── Execution-context overlay (state + derivations live in the hook) ──
    const execution = bag.execution;
    const dimmed = bag.dimmed === true;
    const {
      chipRef,
      previewOpen: contextPreviewOpen,
      togglePreview,
      closePreview,
      contextCounts,
      effectiveRingStatus,
      effectiveRingType,
      executionStatusLabel,
    } = useExecutionOverlay({ execution, ringStatus, ringType });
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
      onContextSelect,
      onContextsOpenClick,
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
    } = useBaseNode({
      nodeId,
      mode,
      ringStatus: effectiveRingStatus,
      ringType: effectiveRingType,
    });

    // Ring animation on a live tick. `changed` is sticky and false on first
    // paint (see the hook), so a flow that loads with statuses already set
    // never animates; only real transitions after mount do.
    //  - `ringAppeared`: the node OBTAINED a status (ring appears where there
    //    was none) — fade it in, the "statuses just updated" reveal.
    //  - `flashRing`: the ring ENTERED failed — a red attention pulse.
    // A routine status→status change (e.g. running→success) is neither, so
    // it stays a calm colour fade.
    const ringTransition = useStatusTransition(effectiveRingStatus);
    const ringAppeared = ringTransition.changed && ringTransition.previous === undefined;
    const flashRing = ringTransition.changed && effectiveRingStatus === "failed";
    // Same appeared-vs-cold-load distinction for the chip. The chip itself
    // mounts only once counts exist, so it can't tell a cold load of an
    // in-progress run from a live acquisition — BaseNode is always mounted
    // and can. Tracks presence (boolean), not content: count *changes* are
    // the chip's own per-segment concern.
    const chipPresence = useStatusTransition(contextCounts !== null);
    const chipAppeared = chipPresence.changed && contextCounts !== null;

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
          (appendixEnabledForNode || (effectiveRingStatus && resolvedRingType !== "inset")) &&
            "overflow-visible",
          // Focused context did not reach this node: visibly parked, still
          // present. Never blank, never failed-looking. The transition is
          // suppressed under prefers-reduced-motion (WCAG 2.2 AA).
          dimmed && "opacity-40 saturate-50 transition-opacity motion-reduce:transition-none",
        )}
        selected={selected}
        showSourceHandle={showSourceHandle}
        showTargetHandle={showTargetHandle}
        handleOffset={handleOffset}
        data-status={effectiveRingStatus}
        data-dimmed={dimmed || undefined}
      >
        {effectiveRingStatus && (
          <StatusRing
            status={effectiveRingStatus}
            height={nodeHeight}
            ringWave={ringWave}
            variant={resolvedRingType}
            appeared={ringAppeared}
            flash={flashRing}
          />
        )}

        {/* The folded corner with its close cross is an authoring
            affordance (delete node) — display/submit modes get no cross. */}
        {resolvedMode === "edit" && <NodeFold onClose={onClose} />}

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

        {contextCounts ? (
          // Multi-context node: the segmented chip replaces the status tag
          // in its slot and doubles as the preview's visible click target.
          <div className="flex justify-end px-3 -mt-1">
            <NodeContextChip
              ref={chipRef}
              counts={contextCounts}
              appeared={chipAppeared}
              expanded={contextPreviewOpen}
              onToggle={togglePreview}
            />
          </div>
        ) : effectiveRingStatus ? (
          <NodeStatusTag status={effectiveRingStatus} label={statusLabel ?? executionStatusLabel} />
        ) : executionStatusLabel ? (
          // Non-canonical focused status ("skipped", "on-hold"): the status
          // tag's base shape in its slot, muted — no ring colour to borrow.
          <div className="flex justify-end px-3 -mt-1">
            <span className={cn(statusTagVariants(), "bg-muted text-muted-foreground ring-border")}>
              {executionStatusLabel}
            </span>
          </div>
        ) : null}

        {execution && contextPreviewOpen && (
          <NodeToolbar
            isVisible
            position={Position.Bottom}
            // Portal layer above nodes/edges at screen scale: readable and
            // clickable at any zoom, tracks the node on pan/drag, and — the
            // load-bearing property — zero effect on node geometry or ELK.
            className="nodrag nopan"
          >
            <NodeContextPreview
              execution={execution}
              display={bag.contextDisplay}
              onSelectContext={
                onContextSelect
                  ? (contextId) => {
                      closePreview();
                      onContextSelect(contextId);
                    }
                  : undefined
              }
              onOpenFullList={onContextsOpenClick}
            />
          </NodeToolbar>
        )}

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
