import type { HierarchyNode, FlowNode } from "../types/flow.types";
import { NODE_WIDTH, NODE_HEIGHT, HORIZONTAL_GAP, VERTICAL_GAP } from "../constants/layout";

export function flattenHierarchy(hierarchy: HierarchyNode[]): FlowNode[] {
  const isFlat = hierarchy.every((n) => !n.children?.length);

  if (isFlat) {
    return hierarchy.map((node, index) => ({
      id: node.id,
      type: node.type,
      position: {
        x: index * (NODE_WIDTH + HORIZONTAL_GAP),
        y: 0,
      },
      data: {
        ...node.data,
        label: node.label,
        ...(node.actions ? { actions: node.actions } : {}),
      },
      actions: node.actions,
    }));
  }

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
        data: {
          ...node.data,
          label: node.label,
          ...(node.actions ? { actions: node.actions } : {}),
        },
        actions: node.actions,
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
