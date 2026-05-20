import { createContext, type ReactNode } from "react";
import type { FlowMessage, FlowEvent } from "com.db.tws.xsight.flow.api";
import type { MessageReceiverService } from "../services/message-receiver.service";
import type { FlowConfigDefaults } from "../stores/flow-config.defaults";
import { useEditorReceiver } from "../hooks/use-editor-receiver";

export interface EditorContextValue {
  receiver: MessageReceiverService | null;
  lastMessage: FlowMessage | null;
  sendEvent: (event: FlowEvent) => void;
}

export const EditorContext = createContext<EditorContextValue | undefined>(undefined);

export interface EditorProviderProps {
  allowedOrigins?: string[];
  /**
   * Host-supplied override for the editor's built-in flow-config defaults
   * (`DEFAULT_FLOW_CONFIG`). Any field provided here replaces the
   * corresponding built-in default — applied when a loaded
   * `FlowDocument` omits the field. Useful when an integrator wants a
   * neutral baseline (e.g. orthogonal + outer) without forcing it on
   * every flow they load.
   */
  defaults?: Partial<FlowConfigDefaults>;
  children: ReactNode;
}

export function EditorProvider({ allowedOrigins, defaults, children }: EditorProviderProps) {
  const value = useEditorReceiver(allowedOrigins, defaults);
  return <EditorContext.Provider value={value}>{children}</EditorContext.Provider>;
}
