import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  ExecutionState,
  FlowDocument,
  FlowMessage,
  FlowEvent,
  FlowData,
} from "com.db.tws.xsight.flow.api";
import type { FlowConfig, FlowParent } from "com.db.tws.xsight.flow.api";
import type { FlowContextValue } from "../FlowContext";

export function useFlowMessaging(allowedOrigins?: string[]): FlowContextValue {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [lastEvent, setLastEvent] = useState<FlowEvent | null>(null);
  const [isReady, setIsReady] = useState(false);

  const resolvedOrigins = useMemo(
    () => allowedOrigins ?? (typeof window !== "undefined" ? [window.location.origin] : []),
    [allowedOrigins],
  );

  const postMessageToIframe = useCallback(
    (message: FlowMessage) => {
      const iframe = iframeRef.current;
      if (!iframe?.contentWindow) return;

      // Post to all allowed origins — the browser only delivers
      // the message if the target window's origin matches.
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

  const sendFlowDocument = useCallback(
    (document: FlowDocument) => {
      postMessageToIframe({ type: "FLOW_DATA", payload: document });
    },
    [postMessageToIframe],
  );

  const sendFlowData = useCallback(
    (data: FlowData, config?: FlowConfig, parent?: FlowParent) => {
      sendFlowDocument({ data, config, parent });
    },
    [sendFlowDocument],
  );

  const sendExecutionState = useCallback(
    (state: ExecutionState) => {
      postMessageToIframe({ type: "EXECUTION_STATE", payload: state });
    },
    [postMessageToIframe],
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

  return useMemo<FlowContextValue>(
    () => ({ sendFlowData, sendFlowDocument, sendExecutionState, lastEvent, isReady, iframeRef }),
    [sendFlowData, sendFlowDocument, sendExecutionState, lastEvent, isReady],
  );
}
