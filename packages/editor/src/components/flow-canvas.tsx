import { ReactFlow, Controls, MiniMap, Background, BackgroundVariant, Panel } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  nodeTypes,
  edgeTypes,
  NodeActionContext,
  NodeSearchDialog,
  ZoomSlider,
  useNodeSearchDialog,
} from "com.db.tws.xsight.flow.components";
import { useFlowCanvas } from "../hooks/use-flow-canvas";

const shortcutKey = (): string =>
  typeof navigator !== "undefined" && /Mac/i.test(navigator.platform) ? "⌘ K" : "Ctrl K";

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
  const search = useNodeSearchDialog();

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
          <ZoomSlider position="bottom-center" />
          <MiniMap />
          <Background variant={BackgroundVariant.Dots} gap={12} size={1} />
          <Panel position="top-right">
            <button
              type="button"
              onClick={() => search.onOpenChange(true)}
              className="inline-flex items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-sm text-muted-foreground shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Open node search"
            >
              <span>Search nodes</span>
              <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
                {shortcutKey()}
              </kbd>
            </button>
          </Panel>
          <NodeSearchDialog open={search.open} onOpenChange={search.onOpenChange} />
        </ReactFlow>
      </NodeActionContext.Provider>
    </div>
  );
}
