import { createContext, type ReactNode } from "react";
import type { FlowMessage, FlowEvent } from "com.db.tws.xsight.flow.api";
import type { MessageReceiverService } from "../services/message-receiver.service";
import { useEditorReceiver } from "../hooks/use-editor-receiver";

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
  const value = useEditorReceiver(allowedOrigins);
  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}
