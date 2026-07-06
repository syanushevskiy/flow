import { createContext } from "react";
import type { ExecutionState, FlowDocument, FlowEvent, FlowData } from "com.db.tws.xsight.flow.api";
import type { FlowConfig, FlowParent } from "com.db.tws.xsight.flow.api";

export interface FlowContextValue {
  /**
   * Send flow data to the iframe editor.
   * @param parent — document-level parent reference; the editor renders
   *   a back-to-parent pill when set. Use this when sending a subflow
   *   in response to a `NODE_OPEN_CLICK` event.
   */
  sendFlowData(data: FlowData, config?: FlowConfig, parent?: FlowParent): void;
  /**
   * Send a complete {@link FlowDocument} — the canonical wire shape,
   * including `revision` and the atomic `execution` passenger that the
   * positional {@link sendFlowData} convenience does not cover.
   */
  sendFlowDocument(document: FlowDocument): void;
  /**
   * Send a standalone execution overlay snapshot (`EXECUTION_STATE`).
   * Pure paint on the editor side — no re-layout. The snapshot's
   * `revision` must echo the loaded document's or the editor drops it.
   */
  sendExecutionState(state: ExecutionState): void;
  /** The last event received from the iframe */
  lastEvent: FlowEvent | null;
  /** Whether the iframe has loaded and sent FLOW_LOADED */
  isReady: boolean;
  /** Reference to the iframe element (for advanced use) */
  iframeRef: React.RefObject<HTMLIFrameElement | null>;
}

export const FlowContext = createContext<FlowContextValue | undefined>(undefined);
