import type { HierarchyNode, FlowEdge } from "com.db.tws.xsight.flow.api";

export function deriveEdges(hierarchy: HierarchyNode[]): FlowEdge[] {
  const edges: FlowEdge[] = [];

  function walk(nodes: HierarchyNode[], parentId?: string) {
    for (const node of nodes) {
      if (parentId) {
        edges.push({
          id: `${parentId}->${node.id}`,
          source: parentId,
          target: node.id,
        });
      }
      if (node.children?.length) {
        walk(node.children, node.id);
      }
    }
  }

  walk(hierarchy);
  return edges;
}
