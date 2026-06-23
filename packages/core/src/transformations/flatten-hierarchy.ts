import type { FlowNode, FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { NODE_WIDTH, HORIZONTAL_GAP } from "../constants/layout";
import { enrichNodeData } from "./enrich-node-data";

/**
 * Turns a flat flow-node list into positioned + enriched layout nodes.
 * Flow nodes carry no position, so this just assigns each a throwaway
 * initial position along a single row — the layout engine (ELK) computes
 * the real positions from the explicit edges.
 */
export function flattenHierarchy(nodes: FlowNode[]): FixedLayoutNode[] {
  return nodes.map((node, index) => ({
    ...node,
    position: { x: index * (NODE_WIDTH + HORIZONTAL_GAP), y: 0 },
    data: enrichNodeData(node),
  }));
}
