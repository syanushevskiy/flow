import type { HierarchyNode, FlowNode } from "../types/flow.types";

const NODE_WIDTH = 200;
const NODE_HEIGHT = 80;
const HORIZONTAL_GAP = 50;
const VERTICAL_GAP = 80;

export function flattenHierarchy(hierarchy: HierarchyNode[]): FlowNode[] {
  const nodes: FlowNode[] = [];
  let yOffset = 0;

  function walk(items: HierarchyNode[], depth: number) {
    for (const node of items) {
      nodes.push({
        id: node.id,
        type: node.type,
        position: {
          x: depth * (NODE_WIDTH + HORIZONTAL_GAP),
          y: yOffset * (NODE_HEIGHT + VERTICAL_GAP),
        },
        data: { ...node.data, label: node.label },
      });
      yOffset++;

      if (node.children?.length) {
        walk(node.children, depth + 1);
      }
    }
  }

  walk(hierarchy, 0);
  return nodes;
}
