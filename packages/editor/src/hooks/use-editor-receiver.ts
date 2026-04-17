import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FlowMessage, FlowEvent } from "com.db.tws.xsight.flow.api";
import { MessageReceiverService } from "../services/message-receiver.service";
import { syncFromIframe } from "../stores/actions/sync-from-iframe.action";
import type { EditorContextValue } from "../providers/editor.provider";

export function useEditorReceiver(allowedOrigins?: string[]): EditorContextValue {
  const resolvedOrigins = useMemo(
    () => allowedOrigins ?? (typeof window !== "undefined" ? [window.location.origin] : []),
    [allowedOrigins],
  );
  const [lastMessage, setLastMessage] = useState<FlowMessage | null>(null);
  const receiverRef = useRef<MessageReceiverService | null>(null);

  useEffect(() => {
    const receiver = new MessageReceiverService({ allowedOrigins: resolvedOrigins });
    receiverRef.current = receiver;

    receiver.onMessage((message) => {
      setLastMessage(message);
      syncFromIframe(message);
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
