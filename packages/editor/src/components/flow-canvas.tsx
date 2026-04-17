import { ReactFlow, Controls, MiniMap, Background, BackgroundVariant } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { nodeTypes, edgeTypes, NodeActionContext } from "com.db.tws.xsight.flow.components";
import { useFlowCanvas } from "../hooks/use-flow-canvas";

export function FlowCanvas() {
  const {
    nodes,
    edges,
    viewport,
    isEditMode,
    nodeActionCallbacks,
    onSelectionChange,
    onViewportChange,
    onNodesChange,
    onEdgesChange,
    onConnect,
  } = useFlowCanvas();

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
          onNodesChange={isEditMode ? onNodesChange : undefined}
          onEdgesChange={isEditMode ? onEdgesChange : undefined}
          onConnect={isEditMode ? onConnect : undefined}
          nodesDraggable={isEditMode}
          nodesConnectable={isEditMode}
          elementsSelectable
          deleteKeyCode={isEditMode ? "Backspace" : null}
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
