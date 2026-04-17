import type { HierarchyNode, FlowNode } from "../types/flow.types";
import { NODE_WIDTH, NODE_HEIGHT, HORIZONTAL_GAP, VERTICAL_GAP } from "../constants/layout";
import { enrichNodeData } from "./enrich-node-data";

function toFlowNode(node: HierarchyNode, x: number, y: number): FlowNode {
  return {
    id: node.id,
    type: node.type,
    position: { x, y },
    data: enrichNodeData({ ...node.data, label: node.label }, node.actions),
    actions: node.actions,
  };
}

export function flattenHierarchy(hierarchy: HierarchyNode[]): FlowNode[] {
  const isFlat = hierarchy.every((n) => !n.children?.length);

  if (isFlat) {
    return hierarchy.map((node, index) =>
      toFlowNode(node, index * (NODE_WIDTH + HORIZONTAL_GAP), 0),
    );
  }

  const nodes: FlowNode[] = [];
  let yOffset = 0;

  function walk(items: HierarchyNode[], depth: number) {
    for (const node of items) {
      nodes.push(
        toFlowNode(
          node,
          depth * (NODE_WIDTH + HORIZONTAL_GAP),
          yOffset * (NODE_HEIGHT + VERTICAL_GAP),
        ),
      );
      yOffset++;

      if (node.children?.length) {
        walk(node.children, depth + 1);
      }
    }
  }

  walk(hierarchy, 0);
  return nodes;
}
