import type { FlowNode, FixedLayoutNode } from "com.db.tws.xsight.flow.api";
import { NODE_WIDTH, HORIZONTAL_GAP } from "../constants/layout";

/**
 * Turns a flat flow-node list into positioned layout nodes. Flow nodes
 * carry no position, so this just assigns each a throwaway initial position
 * along a single row — the layout engine (ELK) computes the real positions
 * from the explicit edges. Node fields (including `form` and `data`) pass
 * through unchanged; the canvas builds its render payload separately.
 */
export function flattenHierarchy(nodes: FlowNode[]): FixedLayoutNode[] {
  return nodes.map((node, index) => ({
    ...node,
    position: { x: index * (NODE_WIDTH + HORIZONTAL_GAP), y: 0 },
    // React Flow requires node `data`; the wire `FlowNode` has none, and the
    // editor overwrites this with the render projection at the canvas boundary.
    data: {},
  }));
}
