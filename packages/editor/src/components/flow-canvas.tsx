import { useCoreFlow } from "@flow/client";

export function FlowCanvas() {
  const { nodes, edges, viewport, nodeCount, edgeCount } = useCoreFlow();

  return (
    <div className="flex-1 relative bg-muted/30">
      <div
        className="absolute inset-0 overflow-hidden"
        style={{
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
          transformOrigin: "0 0",
        }}
      >
        {nodes.map((node) => (
          <div
            key={node.id}
            className="absolute rounded-lg border bg-card p-3 shadow-sm"
            style={{ left: node.position.x, top: node.position.y, width: 200 }}
          >
            <p className="text-sm font-medium">{String(node.data.label ?? node.id)}</p>
            <p className="text-xs text-muted-foreground">{node.type}</p>
          </div>
        ))}
      </div>
      <div className="absolute bottom-2 left-2 text-xs text-muted-foreground">
        {nodeCount} nodes, {edgeCount} edges
      </div>
    </div>
  );
}
