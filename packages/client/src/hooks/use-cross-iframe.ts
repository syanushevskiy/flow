import { useContext } from "react";
import type { FlowMessage } from "@flow/api";
import { CrossIframeContext, type CrossIframeContextValue } from "../providers/cross-iframe.provider";

export interface UseCrossIframeReturn {
  lastEvent: FlowMessage | null;
  send: (message: FlowMessage) => void;
}

export function useCrossIframe(): UseCrossIframeReturn {
  const context = useContext<CrossIframeContextValue | undefined>(CrossIframeContext);
  if (!context) throw new Error("useCrossIframe must be used within CrossIframeProvider");

  return {
    lastEvent: context.lastEvent,
    send: (message: FlowMessage) => context.service?.send(message),
  };
}
