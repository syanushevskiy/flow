import { createContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { FlowMessage, FlowEvent } from "com.db.tws.xsight.flow.api";
import { MessageReceiverService } from "../services/message-receiver.service";
import { syncFromIframe } from "../stores/actions/sync-from-iframe.action";

export interface EditorContextValue {
  receiver: MessageReceiverService | null;
  lastMessage: FlowMessage | null;
  sendEvent: (event: FlowEvent) => void;
}

export const EditorContext = createContext<EditorContextValue | undefined>(undefined);

export interface EditorProviderProps {
  allowedOrigins?: string[];
  children: ReactNode;
}

export function EditorProvider({ allowedOrigins, children }: EditorProviderProps) {
  const resolvedOrigins =
    allowedOrigins ?? (typeof window !== "undefined" ? [window.location.origin] : []);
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

  const sendEvent = (event: FlowEvent) => {
    receiverRef.current?.sendEvent(event);
  };

  return (
    <EditorContext.Provider value={{ receiver: receiverRef.current, lastMessage, sendEvent }}>
      {children}
    </EditorContext.Provider>
  );
}
