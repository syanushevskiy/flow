import { useCallback, useContext, useMemo } from "react";
import {
  ReactFlow,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  type OnSelectionChangeFunc,
  type Viewport,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { nodeTypes, edgeTypes, NodeActionContext } from "@flow/components";
import type { NodeActionCallbacks } from "@flow/components";
import { useInternalFlow } from "../hooks/use-flow";
import { EditorContext } from "../providers/editor.provider";

export function FlowCanvas() {
  const { nodes, edges, viewport, selectNodes, setViewport } = useInternalFlow();
  const editorCtx = useContext(EditorContext);

  const onSelectionChange: OnSelectionChangeFunc = useCallback(
    ({ nodes: selectedNodes }) => {
      selectNodes(selectedNodes.map((n) => n.id));
    },
    [selectNodes],
  );

  const onViewportChange = useCallback(
    (vp: Viewport) => {
      setViewport(vp);
    },
    [setViewport],
  );

  const nodeActionCallbacks = useMemo<NodeActionCallbacks>(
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

  return (
    <div className="flex-1 relative" style={{ minHeight: 0 }}>
      <NodeActionContext.Provider value={nodeActionCallbacks}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          defaultViewport={viewport}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          defaultEdgeOptions={{ type: "animated" }}
          onSelectionChange={onSelectionChange}
          onViewportChange={onViewportChange}
          fitView
          fitViewOptions={{ padding: 0.2 }}
        >
          <Controls />
          <MiniMap />
          <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
        </ReactFlow>
      </NodeActionContext.Provider>
    </div>
  );
}
