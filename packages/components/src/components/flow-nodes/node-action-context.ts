import { createContext, useContext } from "react";

export interface NodeActionCallbacks {
  onSettingsClick?: (nodeId: string) => void;
  onLinkStageClick?: (nodeId: string) => void;
  onClose?: (nodeId: string) => void;
  isEditMode?: boolean;
  editingNodeId?: string | null;
  editingField?: "title" | "subtitle" | null;
  onTitleDoubleClick?: (nodeId: string) => void;
  onSubtitleDoubleClick?: (nodeId: string) => void;
  onTitleChange?: (nodeId: string, value: string) => void;
  onSubtitleChange?: (nodeId: string, value: string) => void;
  onEditBlur?: () => void;
}

export const NodeActionContext = createContext<NodeActionCallbacks>({});

export function useNodeActions(): NodeActionCallbacks {
  return useContext(NodeActionContext);
}
