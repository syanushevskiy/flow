// Framework-agnostic host SDK: one function, typed events, and the protocol
// types a host needs, re-exported (and inlined into the published .d.ts) so
// nothing else has to be installed.

export { createFlowEditor } from "./create-flow-editor";
export type { FlowEditorHandle, FlowEditorOptions, Unsubscribe } from "./create-flow-editor";

// The document a host sends (FLOW_DATA)
export type {
  FlowDocument,
  FlowData,
  FlowNode,
  FlowNodeBase,
  FlowNodeBaseStatus,
  FlowNodeAction,
  FlowEdge,
  FlowMode,
  NodeForm,
  NodeFormSchema,
  NodeFormUiSchema,
  ContextDisplay,
  ContextDisplayColumn,
  FlowConfig,
  ToolbarConfig,
  RingType,
  FlowDirection,
  FlowEdgeRouting,
  FlowParent,
  EdgeCondition,
  ConditionExpression,
  ConditionComparand,
  ConditionComparisonOperator,
  ConditionLogicalOperator,
  ConditionOperand,
  EdgeRouting,
  EdgeRoutingData,
  ElkEdgeSection,
  ElkPoint,
} from "com.db.tws.xsight.flow.api";

// Live execution state a host paints over the flow (EXECUTION_STATE)
export type {
  ExecutionState,
  NodeExecution,
  NodeStatusCount,
  ContextRow,
  ExecutionFocus,
} from "com.db.tws.xsight.flow.api";

// Messages and the events the editor sends back
export type {
  FlowMessage,
  FlowDataMessage,
  ExecutionStateMessage,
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
  FixedLayoutNode,
  Viewport,
  HistoryEntry,
} from "com.db.tws.xsight.flow.api";
