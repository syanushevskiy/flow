import { useContext, useMemo } from "react";
import type { NodeActionCallbacks } from "@flow/components";
import { EditorContext } from "../providers/editor.provider";

export function useNodeActionCallbacks(): NodeActionCallbacks {
  const editorCtx = useContext(EditorContext);

  return useMemo<NodeActionCallbacks>(
    () => ({
      onSettingsClick: (nodeId: string) => {
        editorCtx?.sendEvent({
          type: "NODE_SETTINGS_CLICK",
          payload: { nodeId },
        });
      },
      onLinkStageClick: (nodeId: string) => {
        editorCtx?.sendEvent({
          type: "NODE_LINK_STAGE_CLICK",
          payload: { nodeId },
        });
      },
      onClose: (nodeId: string) => {
        editorCtx?.sendEvent({
          type: "NODE_CLOSE",
          payload: { nodeId },
        });
      },
    }),
    [editorCtx],
  );
}
