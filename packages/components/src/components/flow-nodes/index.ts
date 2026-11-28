import { InitiationNode } from "./initiation-node";
import { EndingNode } from "./ending-node";
import { RegularNode } from "./regular-node";
import { RunningNode } from "./running-node";
import { FailedNode } from "./failed-node";
import { SuccessNode } from "./success-node";
import { SuccessInsetNode } from "./success-inset-node";
import { RunningInsetNode } from "./running-inset-node";
import { FailedInsetNode } from "./failed-inset-node";
import { SubflowNode } from "./subflow-node";

// Primitive shell
export { NodePrimitive, baseNodeVariants, type NodePrimitiveProps } from "./node-primitive";

// Composed node
export { BaseNode, type BaseNodeProps } from "./base-node";

// Building blocks
export { NodeFold, type NodeFoldProps } from "./node-fold";
export { NodeHeader, type NodeHeaderProps } from "./node-header";
export { NodeStatusTag, statusTagVariants, type NodeStatusTagProps } from "./node-status-tag";
export {
  NodeActions,
  ActionButton,
  ActionsDropdown,
  type NodeActionsProps,
  type ActionButtonProps,
  type ActionsDropdownProps,
} from "./node-actions";

// Ring
export {
  StatusRing,
  RING_GAP,
  type StatusRingProps,
  type RingStatus,
  type RingType,
} from "./status-ring";

// Factory
export { createFlowNode, type FlowNodeConfig } from "./create-flow-node";

// Concrete node types
export { InitiationNode } from "./initiation-node";
export { EndingNode } from "./ending-node";
export { RegularNode } from "./regular-node";
export { RunningNode } from "./running-node";
export { FailedNode } from "./failed-node";
export { SuccessNode } from "./success-node";
export { SuccessInsetNode } from "./success-inset-node";
export { RunningInsetNode } from "./running-inset-node";
export { FailedInsetNode } from "./failed-inset-node";
export { SubflowNode } from "./subflow-node";
export {
  useSubflowNode,
  type UseSubflowNodeOptions,
  type UseSubflowNodeReturn,
} from "./hooks/use-subflow-node";

// Context
export { NodeActionContext, useNodeActions, type NodeActionCallbacks } from "./node-action-context";
export {
  HandleOrientationContext,
  useHandleOrientation,
  type HandleOrientation,
} from "./handle-orientation-context";
export {
  AppendixContext,
  useAppendix,
  resolveAppendixPosition,
  APPENDIX_POSITION_FOR_ORIENTATION,
  type AppendixContextValue,
} from "./appendix-context";
export { NodeAppendix, type NodeAppendixProps, type AppendixPosition } from "./node-appendix";
export {
  type AppendixEntry,
  type AppendixBoundsArgs,
  type AppendixBounds,
  type AppendixMargin,
  appendixEntriesFromForm,
  estimateAppendixHeight,
  estimateAppendixWidth,
  computeAppendixHeights,
  computeAppendixBounds,
  APPENDIX_MAX_WIDTH_MULTIPLIER,
  RING_CLEARANCE_PX,
} from "./node-appendix.utils";
export { toNodeRenderData, type NodeRenderData } from "./node-render-data";
export { NodeAppendixList, type NodeAppendixListProps } from "./node-appendix-list";
export { NodeAppendixToggle, type NodeAppendixToggleProps } from "./node-appendix-toggle";
export { NodeContextChip, type NodeContextChipProps } from "./node-context-chip";
export { NodeContextPreview, type NodeContextPreviewProps } from "./node-context-preview";
export {
  CONTEXT_PREVIEW_ROW_LIMIT,
  contextCellsFromDisplay,
  orderStatusCounts,
  totalContextCount,
  formatContextCount,
  summarizeStatusCounts,
  type ContextCell,
} from "./node-context.utils";
export {
  resolveNodeRing,
  resolveNodeRingType,
  resolveNodeHandleOffset,
  getNodeRingGeometry,
  computeRingBounds,
  dominantStatus,
  asRingStatus,
  executionRingStatus,
  type NodeRing,
  type RingExecution,
  type ResolveNodeRingArgs,
  type NodeRingGeometry,
  type RingBoundsArgs,
  type RingBounds,
} from "./node-ring.utils";
export { ringWaveLengths, bodyTransitLength, type NodeBorder } from "./ring-geometry.utils";
export { tokenizeSql, SQL_TOKEN_CLASSES, type SqlToken, type SqlTokenKind } from "./tokenize-sql";

export const nodeTypes = {
  initiation: InitiationNode,
  ending: EndingNode,
  regular: RegularNode,
  running: RunningNode,
  failed: FailedNode,
  success: SuccessNode,
  "success-inset": SuccessInsetNode,
  "running-inset": RunningInsetNode,
  "failed-inset": FailedInsetNode,
  subflow: SubflowNode,
} as const;

/**
 * The node `type` strings that have a registered renderer — the set of
 * "known" types. Consumers (e.g. `sanitizeFlowData`) use it to detect
 * unknown/empty types and fall them back to `"regular"`.
 */
export const NODE_TYPE_NAMES: readonly string[] = Object.keys(nodeTypes);

/**
 * `nodeTypes` for `<ReactFlow nodeTypes={…}>` with a graceful fallback: any
 * node whose `type` has no registered renderer — a host-specific type like
 * `"jdbc-data-pump"`, or a node with no `type` at all (React Flow looks that
 * up as `"default"`) — resolves to {@link RegularNode} instead of React
 * Flow's bare, unstyled default box (which would also log error 003).
 *
 * Implemented as a Proxy because React Flow resolves the renderer per node
 * via a direct `nodeTypes[node.type]` index at render time (see
 * `NodeWrapper` in @xyflow/react). The `get` trap only intercepts that
 * lookup; it does NOT enumerate keys, so React Flow's dev-mode
 * type-change warning (`Object.keys(nodeTypes)`) still sees only the real
 * registered types. Crucially, `node.type` itself is left untouched in the
 * store, so the original host type round-trips back unchanged in
 * `NODE_UPDATED` and keeps its `react-flow__node-<type>` wrapper class.
 */
export const nodeTypesWithFallback: typeof nodeTypes = new Proxy(nodeTypes, {
  get(target, key: string | symbol) {
    if (key in target) return Reflect.get(target, key);
    // Unregistered string type (or React Flow's "default") → regular node.
    // Non-string keys (symbols React internals may probe) pass through.
    return typeof key === "string" ? RegularNode : undefined;
  },
}) as typeof nodeTypes;
