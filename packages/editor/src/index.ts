// Components
export { EditorToolbar } from "./components/editor-toolbar";
export { EditorSidebar } from "./components/editor-sidebar";
export { FlowCanvas } from "./components/flow-canvas";

// Provider (iframe-side)
export {
  EditorProvider,
  EditorContext,
  type EditorContextValue,
  type EditorProviderProps,
} from "./providers/editor.provider";

// Hooks
export { useEditorToolbar } from "./hooks/use-editor-toolbar";
export { useEditorSidebar } from "./hooks/use-editor-sidebar";
export { useInternalFlow, type UseInternalFlowReturn } from "./hooks/use-flow";
export { useEditor, type UseEditorReturn } from "./hooks/use-editor";
export { useHistory, type UseHistoryReturn } from "./hooks/use-history";
export { useEditMode, type UseEditModeReturn } from "./hooks/use-edit-mode";

// Stores
export {
  flowState,
  getSelectedNodes,
  setHierarchy,
  setFlowData,
  addNode,
  removeNode,
  updateNodePosition,
  updateNodeData,
  addEdge,
  removeEdge,
  selectNodes,
  setViewport,
  restoreSnapshot,
  applyNodeChanges,
  applyEdgeChanges,
  resetFlow,
  type FlowState,
} from "./stores/flow.store";
export {
  editorState,
  setTool,
  setMode,
  selectNode,
  togglePanel,
  enterEditMode,
  exitEditMode,
  setEditingNode,
  resetEditor,
  type EditorState,
  type EditorTool,
  type EditSnapshot,
} from "./stores/editor.store";
export { historyState, pushHistory, undo, redo, type HistoryState } from "./stores/history.store";

// Composite actions
export { deleteNodeWithHistory } from "./stores/actions/delete-node.action";
export { syncFromIframe } from "./stores/actions/sync-from-iframe.action";
export { startEditMode, cancelEditMode, saveEditMode } from "./stores/actions/edit-mode.action";

// Services
export {
  MessageReceiverService,
  type MessageReceiverConfig,
} from "./services/message-receiver.service";
export { flowMessageSchema, type ValidatedFlowMessage } from "./services/validation.service";
export { type AuditService, type AuditEvent, ConsoleAuditService } from "./services/audit.service";
