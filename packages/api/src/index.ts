// Wire-protocol type contracts. `api` is the canonical home of every
// type that crosses the host↔editor boundary or appears in published
// documents. `api` is types-only and has no runtime dependencies.

// Node, edge, viewport types
export type {
  FlowMode,
  FlowNodeAction,
  FlowNodeBaseStatus,
  FlowNodeBase,
  NodeForm,
  NodeFormSchema,
  NodeFormUiSchema,
  ContextDisplay,
  ContextDisplayColumn,
  FlowNode,
  FixedLayoutNode,
  FlowEdge,
  Viewport,
  DerivedFlowState,
} from "./flow-node.types";

// Execution-context overlay (live run state painted over the document)
export type {
  ExecutionState,
  NodeExecution,
  NodeStatusCount,
  ContextRow,
  ExecutionFocus,
} from "./execution.types";

// Editor configuration types
export type {
  FlowConfig,
  ToolbarConfig,
  RingType,
  FlowDirection,
  FlowEdgeRouting,
} from "./flow-config.types";

// Document-level navigation metadata
export type { FlowParent } from "./flow-document.types";

// Ring + progress-wave types
export type { RingStatus, WaveTiming } from "./ring.types";

// Flow data type
export type { FlowData } from "./flow-data.types";

// Flow document — `{ data, config? }` envelope shared between HTTP and postMessage
export type { FlowDocument } from "./flow-document.types";

// Message types (host -> iframe)
export type {
  FlowMessage,
  FlowMessagePayload,
  FlowDataMessage,
  ExecutionStateMessage,
} from "./messages";

// Event types (iframe -> host)
export type {
  FlowEvent,
  FlowEventType,
  FlowEventPayloadMap,
  FlowLoadedPayload,
  FlowDataLoadedPayload,
  FlowUpdatedPayload,
  NodeSelectedPayload,
  NodeDeletedPayload,
  NodeAddedPayload,
  NodeMovedPayload,
  NodeUpdatedPayload,
  EdgeUpdatedPayload,
  PropertyChange,
  PropertyChangeField,
  NodeOpenClickPayload,
  ContextSelectedPayload,
  ContextBackPayload,
  FlowBackPayload,
  ViewportChangedPayload,
  ModeChangedPayload,
  UndoPayload,
  RedoPayload,
  NodeClickPayload,
  NodeActionClickPayload,
  FlowErrorPayload,
  FlowDataSavedPayload,
  EditModeEnteredPayload,
  EditModeExitedPayload,
} from "./events";

// Shared types
export type { HistoryEntry } from "./history.types";

// Edge-routing types (mode + ELK sections attached to FlowEdge.data.routing)
export type { EdgeRouting, EdgeRoutingData, ElkEdgeSection, ElkPoint } from "./edge-routing.types";

// Edge-condition AST (stored at FlowEdge.data.condition; compiled to CEL by core)
export type {
  EdgeCondition,
  ConditionExpression,
  ConditionComparand,
  ConditionComparisonOperator,
  ConditionLogicalOperator,
  ConditionOperand,
} from "./edge-condition.types";
