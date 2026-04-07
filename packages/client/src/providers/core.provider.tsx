import { useEffect, type ReactNode } from "react";
import { subscribe } from "valtio";
import { flowState } from "../stores/flow.store";
import { useCrossIframe } from "../hooks/use-cross-iframe";

export interface CoreProviderProps {
  children: ReactNode;
}

export function CoreProvider({ children }: CoreProviderProps) {
  const { send } = useCrossIframe();

  useEffect(() => {
    const unsubscribe = subscribe(flowState, () => {
      send({
        type: "FLOW_DATA",
        payload: { nodes: [] },
      });
    });

    return unsubscribe;
  }, [send]);

  return <>{children}</>;
}
