import { createContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { FlowMessage } from "@flow/api";
import { CrossIframeService } from "../services/cross-iframe.service";
import { syncFromIframe } from "../stores/actions/sync-from-iframe.action";

export interface CrossIframeContextValue {
  service: CrossIframeService | null;
  lastEvent: FlowMessage | null;
}

export const CrossIframeContext = createContext<CrossIframeContextValue | undefined>(undefined);

export interface CrossIframeProviderProps {
  allowedOrigins: string[];
  children: ReactNode;
}

export function CrossIframeProvider({ allowedOrigins, children }: CrossIframeProviderProps) {
  const [lastEvent, setLastEvent] = useState<FlowMessage | null>(null);
  const serviceRef = useRef<CrossIframeService | null>(null);

  useEffect(() => {
    const service = new CrossIframeService({ allowedOrigins });
    serviceRef.current = service;

    service.subscribe((message) => {
      setLastEvent(message);
      syncFromIframe(message);
    });

    return () => service.destroy();
  }, [allowedOrigins]);

  return (
    <CrossIframeContext.Provider value={{ service: serviceRef.current, lastEvent }}>
      {children}
    </CrossIframeContext.Provider>
  );
}
