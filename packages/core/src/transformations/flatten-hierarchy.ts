import type { HierarchyNode, FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { NODE_WIDTH, HORIZONTAL_GAP } from "../constants/layout";
import { enrichNodeData } from "./enrich-node-data";

/**
 * Turns a hierarchy node list into positioned + enriched layout nodes.
 * Hierarchy nodes are flat (no nesting), so this just assigns each a
 * throwaway initial position along a single row — the layout engine (ELK)
 * computes the real positions from the explicit edges.
 */
export function flattenHierarchy(hierarchy: HierarchyNode[]): FixedLayoutNode[] {
  return hierarchy.map((node, index) => ({
    ...node,
    position: { x: index * (NODE_WIDTH + HORIZONTAL_GAP), y: 0 },
    data: enrichNodeData(node),
  }));
}
