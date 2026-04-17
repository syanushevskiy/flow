import type { ReactNode } from "react";
import { FlowContext } from "./FlowContext";
import { useFlowMessaging } from "./hooks/use-flow-messaging";

export interface FlowProviderProps {
  /** Allowed origins for postMessage security. Defaults to [window.location.origin]. */
  allowedOrigins?: string[];
  children: ReactNode;
}

export function FlowProvider({ allowedOrigins, children }: FlowProviderProps) {
  const value = useFlowMessaging(allowedOrigins);
  return <FlowContext.Provider value={value}>{children}</FlowContext.Provider>;
}
