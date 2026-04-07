import { useCallback } from "react";
import {
  ReactFlow,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  type OnSelectionChangeFunc,
  type Viewport,
  type OnNodesChange,
  type OnEdgesChange,
  type OnConnect,
  type Connection,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { nodeTypes, edgeTypes, NodeActionContext } from "@flow/components";
import { useInternalFlow } from "../hooks/use-flow";
import { useNodeActionCallbacks } from "../hooks/use-node-action-callbacks";
import { useEditMode } from "../hooks/use-edit-mode";
import {
  applyNodeChanges,
  applyEdgeChanges,
  addEdge,
} from "../stores/flow.store";

export function FlowCanvas() {
  const { nodes, edges, viewport, selectNodes, setViewport } =
    useInternalFlow();
  const nodeActionCallbacks = useNodeActionCallbacks();
  const { isEditMode } = useEditMode();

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

  const onNodesChange: OnNodesChange = useCallback((changes) => {
    applyNodeChanges(changes);
  }, []);

  const onEdgesChange: OnEdgesChange = useCallback((changes) => {
    applyEdgeChanges(changes);
  }, []);

  const onConnect: OnConnect = useCallback((connection: Connection) => {
    if (
      connection.source &&
      connection.target &&
      connection.source !== connection.target
    ) {
      addEdge({
        id: `e-${connection.source}-${connection.target}`,
        source: connection.source,
        target: connection.target,
        type: "animated",
      });
    }
  }, []);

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
