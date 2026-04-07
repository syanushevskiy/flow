import type { HierarchyNode, FlowEdge } from "../types/flow.types";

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
