import { useContext } from "react";
import { FlowContext, type FlowContextValue } from "./FlowContext";

export interface UseFlowReturn {
  /** Send flow data to the editor iframe */
  sendFlowData: FlowContextValue["sendFlowData"];
  /** Send a complete FlowDocument (revision + execution passenger included) */
  sendFlowDocument: FlowContextValue["sendFlowDocument"];
  /** Send a standalone execution overlay snapshot (pure paint, no re-layout) */
  sendExecutionState: FlowContextValue["sendExecutionState"];
  /** Last event received from the iframe */
  lastEvent: FlowContextValue["lastEvent"];
  /** Whether the iframe editor has loaded */
  isReady: boolean;
}

export function useFlow(): UseFlowReturn {
  const context = useContext(FlowContext);
  if (!context) {
    throw new Error("useFlow must be used within a FlowProvider");
  }

  return {
    sendFlowData: context.sendFlowData,
    sendFlowDocument: context.sendFlowDocument,
    sendExecutionState: context.sendExecutionState,
    lastEvent: context.lastEvent,
    isReady: context.isReady,
  };
}
