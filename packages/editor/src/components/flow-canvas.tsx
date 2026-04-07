import { useCallback } from "react";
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
import { useInternalFlow } from "../hooks/use-flow";
import { useNodeActionCallbacks } from "../hooks/use-node-action-callbacks";

export function FlowCanvas() {
  const { nodes, edges, viewport, selectNodes, setViewport } = useInternalFlow();
  const nodeActionCallbacks = useNodeActionCallbacks();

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

  return (
    <div className="flex-1 relative min-h-0">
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
