import { createContext, useContext } from "react";
import type { FlowMode, RingType } from "com.db.tws.xsight.flow.api";

/** Callbacks provided via context to all flow nodes inside a `NodeActionContext.Provider`. */
export interface NodeActionCallbacks {
  /**
   * Flow-level mode propagated to every node. Individual nodes may override
   * via their own `mode` prop or `data.mode`. When unset, nodes default to `"read"`.
   */
  mode?: FlowMode;
  /** Global ring placement variant from FlowConfig, applied as default to all status ring nodes. */
  ringType?: RingType;
  /** Called when the user clicks a node's settings button. */
  onSettingsClick?: (nodeId: string) => void;
  /** Called when the user clicks the "Link stage" button. */
  onLinkStageClick?: (nodeId: string) => void;
  /** Called when the user clicks the "Display" button (read mode). */
  onDisplayClick?: (nodeId: string) => void;
  /** Called when the user clicks the "Submit" button (submit mode). */
  onSubmitClick?: (nodeId: string) => void;
  /** Called when the user clicks the "Monitor" button (submit mode). */
  onMonitorClick?: (nodeId: string) => void;
  /** Called when the user clicks a custom action button on a node. */
  onActionClick?: (nodeId: string, actionId: string) => void;
  /**
   * Called when the user clicks a `subflow`-type node to drill into the
   * subflow it represents. `subflowId` mirrors the node's top-level
   * `subflowId` — the host-recognised identifier of the target flow.
   *
   * `origin` is the screen-space point of the click
   * (`MouseEvent.clientX/Y`, or the focused element's centre for
   * keyboard activation). The editor uses it to anchor the iris
   * transition overlay so it irises out from where the user clicked.
   */
  onOpenClick?: (nodeId: string, subflowId: string, origin?: { x: number; y: number }) => void;
  /** Called when the user clicks the close (×) button on a node. */
  onClose?: (nodeId: string) => void;
  /**
   * Called when the user selects one execution context in a node's
   * preview. The editor emits `CONTEXT_SELECTED`; the host answers with a
   * focused `EXECUTION_STATE`.
   */
  onContextSelect?: (nodeId: string, contextId: string) => void;
  /**
   * Called when the user clicks "Open full list" in a node's context
   * preview. The editor emits `NODE_CONTEXTS_OPEN_CLICK`; the host opens
   * its paginated context table for this node.
   */
  onContextsOpenClick?: (nodeId: string) => void;
  /** ID of the node whose title or subtitle is currently being edited. */
  editingNodeId?: string | null;
  /** Which field is being edited on the active node. */
  editingField?: "title" | "subTitle" | null;
  /** Called when the user double-clicks a node title in edit mode. */
  onTitleDoubleClick?: (nodeId: string) => void;
  /** Called when the user double-clicks a node subtitle in edit mode. */
  onSubtitleDoubleClick?: (nodeId: string) => void;
  /** Called with the new title value when an inline edit is committed. */
  onTitleChange?: (nodeId: string, value: string) => void;
  /** Called with the new subtitle value when an inline edit is committed. */
  onSubtitleChange?: (nodeId: string, value: string) => void;
  /** Called when an inline edit field loses focus or the user presses Escape. */
  onEditBlur?: () => void;
}

export const NodeActionContext = createContext<NodeActionCallbacks>({});

export function useNodeActions(): NodeActionCallbacks {
  return useContext(NodeActionContext);
}
