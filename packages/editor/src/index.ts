// Components
export { EditorToolbar } from "./components/editor-toolbar";
export { FlowCanvas } from "./components/flow-canvas";
export { PropertiesPopover } from "./components/properties-popover";

// Provider (iframe-side)
export {
  EditorProvider,
  EditorContext,
  type EditorContextValue,
  type EditorProviderProps,
} from "./providers/editor.provider";

// Flow-config defaults — host-overridable fallbacks for `FlowConfig` fields
export {
  DEFAULT_FLOW_CONFIG,
  getActiveFlowConfigDefaults,
  setFlowConfigDefaults,
  resetFlowConfigDefaults,
  type FlowConfigDefaults,
} from "./stores/flow-config.defaults";

// Hooks
export { useEditorToolbar } from "./hooks/use-editor-toolbar";
export { usePropertiesPopover, type PropertiesPopoverTarget } from "./hooks/use-properties-popover";
export {
  usePropertiesForm,
  type UsePropertiesFormOptions,
  type UsePropertiesFormReturn,
  type PropertyEntry,
  type EntryType,
  type EntrySource,
} from "./hooks/use-properties-form";
export { useInternalFlow, type UseInternalFlowReturn } from "./hooks/use-flow";
export { useEditor, type UseEditorReturn } from "./hooks/use-editor";
export { useHistory, type UseHistoryReturn } from "./hooks/use-history";
export { useEditMode, type UseEditModeReturn } from "./hooks/use-edit-mode";

// Stores — flow
export {
  flowState,
  getSelectedNodes,
  setHierarchy,
  setFlowData,
  addNode,
  removeNode,
  updateNodePosition,
  updateNodeData,
  updateNodeProperties,
  addEdge,
  removeEdge,
  selectNodes,
  setViewport,
  restoreSnapshot,
  restorePristine,
  capturePristine,
  getIsDirty,
  applyNodeChanges,
  applyEdgeChanges,
  resetFlow,
  type FlowState,
} from "./stores/flow.store";

// Stores — editor (decomposed)
export {
  toolState,
  setTool,
  setMode,
  setPreviousMode,
  setToolbarConfig,
  resetTool,
  type ToolState,
  type EditorTool,
} from "./stores/tool.store";
export {
  selectionState,
  selectNode,
  resetSelection,
  type SelectionState,
} from "./stores/selection.store";
export {
  uiPrefsState,
  setDarkMode,
  setRingType,
  togglePanel,
  resetUiPrefs,
  type UiPrefsState,
} from "./stores/ui-prefs.store";
export {
  editModeState,
  setEditSnapshot,
  setEditingNode,
  resetEditMode,
  type EditModeState,
  type EditSnapshot,
  type EditingField,
} from "./stores/edit-mode.store";
export { resetEditor } from "./stores/reset-editor";

export { historyState, pushHistory, undo, redo, type HistoryState } from "./stores/history.store";

// Composite actions
export { deleteNodeWithHistory } from "./stores/actions/delete-node.action";
export { syncFromIframe } from "./stores/actions/sync-from-iframe.action";
export {
  startEditMode,
  cancelEditMode,
  saveEditMode,
  enterEditMode,
  exitEditMode,
} from "./stores/actions/edit-mode.action";

// Services
export {
  MessageReceiverService,
  type MessageReceiverConfig,
} from "./services/message-receiver.service";
export { flowMessageSchema, type ValidatedFlowMessage } from "./services/validation.service";
export { type AuditService, type AuditEvent, ConsoleAuditService } from "./services/audit.service";

// Logger (Redux-style console logger for valtio stores)
export {
  initFlowLogger,
  configureFlowLogger,
  resetFlowLoggerConfig,
  getFlowLoggerOptions,
  enableLogger,
  disableLogger,
  enableAllLoggers,
  disableAllLoggers,
  setLoggerEnabled,
  isLoggerEnabled,
  getActiveLoggers,
  getLoggerStatus,
  diffFromOps,
  DEFAULT_COLORS,
  LOGGER_STORES,
  type LoggerStoreName,
  type LoggerOptions,
  type LoggerColors,
  type LoggerCallbackContext,
  type LogLevel,
  type ConsoleLike,
  type FormattedOp,
  type DiffEntry,
  type DiffKind,
  type FlowLoggerApi,
  type LoggerStatus,
} from "./stores/logger";
