import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FlowMessage, FlowEvent } from "com.db.tws.xsight.flow.api";
import { MessageReceiverService } from "../services/message-receiver.service";
import { syncFromIframe } from "../stores/actions/sync-from-iframe.action";
import { syncExecutionState } from "../stores/actions/sync-execution-state.action";
import {
  resetFlowConfigDefaults,
  setFlowConfigDefaults,
  type FlowConfigDefaults,
} from "../stores/flow-config.defaults";
import type { EditorContextValue } from "../providers/editor.provider";

export function useEditorReceiver(
  allowedOrigins?: string[],
  defaults?: Partial<FlowConfigDefaults>,
): EditorContextValue {
  const resolvedOrigins = useMemo(
    () => allowedOrigins ?? (typeof window !== "undefined" ? [window.location.origin] : []),
    [allowedOrigins],
  );
  const [lastMessage, setLastMessage] = useState<FlowMessage | null>(null);
  const receiverRef = useRef<MessageReceiverService | null>(null);

  // Apply the host's flow-config defaults override before any FLOW_DATA
  // can land — the receiver below calls syncFromIframe, which reads
  // `getActiveFlowConfigDefaults()`. Reset on unmount so test teardown
  // and multi-mount scenarios return to built-ins cleanly.
  useEffect(() => {
    if (defaults) setFlowConfigDefaults(defaults);
    return () => {
      if (defaults) resetFlowConfigDefaults();
    };
  }, [defaults]);

  useEffect(() => {
    const receiver = new MessageReceiverService({ allowedOrigins: resolvedOrigins });
    receiverRef.current = receiver;

    receiver.onMessage((message) => {
      if (message.type === "EXECUTION_STATE") {
        // Overlay tick: coalesced pure paint, store-level only. Not
        // mirrored into `lastMessage` — a context-value change re-renders
        // every EditorContext consumer per message, which would defeat the
        // rAF coalescing. Deliberately no FLOW_DATA_LOADED ack either —
        // that event marks document loads, and hosts tick execution far
        // too often to ack each frame.
        syncExecutionState(message.payload);
        return;
      }
      setLastMessage(message);
      syncFromIframe(message);
      // Acknowledge that the flow document has been fully applied so
      // the host can hide its "loading flow…" indicator. Distinct from
      // the once-on-mount `FLOW_LOADED` — this fires after every
      // `FLOW_DATA` round-trip (Send, NODE_OPEN_CLICK, FLOW_BACK).
      receiver.sendEvent({ type: "FLOW_DATA_LOADED", payload: {} });
    });

    // Notify host that the editor is loaded
    receiver.sendEvent({
      type: "FLOW_LOADED",
      payload: { version: "0.0.1" },
    });

    return () => receiver.destroy();
  }, [resolvedOrigins]);

  const sendEvent = useCallback((event: FlowEvent) => {
    receiverRef.current?.sendEvent(event);
  }, []);

  return useMemo<EditorContextValue>(
    () => ({ receiver: receiverRef.current, lastMessage, sendEvent }),
    [lastMessage, sendEvent],
  );
}
