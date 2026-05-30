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
  type RingWaveData,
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
  isAppendixEntry,
  extractAppendixEntries,
  estimateAppendixHeight,
  estimateAppendixWidth,
  computeAppendixHeights,
  computeAppendixBounds,
  APPENDIX_MAX_WIDTH_MULTIPLIER,
  RING_CLEARANCE_PX,
} from "./node-appendix.utils";
export { NodeAppendixList, type NodeAppendixListProps } from "./node-appendix-list";
export { NodeAppendixToggle, type NodeAppendixToggleProps } from "./node-appendix-toggle";
export {
  resolveNodeRingType,
  resolveNodeHandleOffset,
  getNodeRingGeometry,
  computeRingBounds,
  type NodeRingGeometry,
  type RingBoundsArgs,
  type RingBounds,
} from "./node-ring.utils";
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
