import { createContext, useContext } from "react";

export interface NodeActionCallbacks {
  onSettingsClick?: (nodeId: string) => void;
  onLinkStageClick?: (nodeId: string) => void;
  onClose?: (nodeId: string) => void;
}

export const NodeActionContext = createContext<NodeActionCallbacks>({});

export function useNodeActions(): NodeActionCallbacks {
  return useContext(NodeActionContext);
}
