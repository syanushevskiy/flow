import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { FlowMessage, FlowEvent, FlowData } from "com.db.tws.xsight.flow.api";
import type { FlowConfig } from "com.db.tws.xsight.flow.core";
import { FlowContext, type FlowContextValue } from "./FlowContext";

export interface FlowProviderProps {
  /** Allowed origins for postMessage security. Defaults to [window.location.origin]. */
  allowedOrigins?: string[];
  children: ReactNode;
}

export function FlowProvider({ allowedOrigins, children }: FlowProviderProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [lastEvent, setLastEvent] = useState<FlowEvent | null>(null);
  const [isReady, setIsReady] = useState(false);

  const resolvedOrigins =
    allowedOrigins ?? (typeof window !== "undefined" ? [window.location.origin] : []);

  const sendFlowData = useCallback(
    (data: FlowData, config?: FlowConfig) => {
      const iframe = iframeRef.current;
      if (!iframe?.contentWindow) return;

      const message: FlowMessage = {
        type: "FLOW_DATA",
        payload: { data, config },
      };

      // Post to all allowed origins — the browser only delivers
      // the message if the iframe's origin matches.
      if (resolvedOrigins.length === 0) {
        iframe.contentWindow.postMessage(message, "*");
      } else {
        for (const origin of resolvedOrigins) {
          iframe.contentWindow.postMessage(message, origin);
        }
      }
    },
    [resolvedOrigins],
  );

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (resolvedOrigins.length > 0 && !resolvedOrigins.includes(event.origin)) {
        return;
      }

      const data = event.data as FlowEvent;
      if (!data?.type) return;

      setLastEvent(data);

      if (data.type === "FLOW_LOADED") {
        setIsReady(true);
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [resolvedOrigins]);

  const value: FlowContextValue = {
    sendFlowData,
    lastEvent,
    isReady,
    iframeRef,
  };

  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
}
