import type { FixedLayoutNode, FlowEdge } from "com.db.tws.xsight.flow.api";
import { NODE_WIDTH, NODE_HEIGHT } from "../constants/layout";

export type LayoutDirection = "horizontal" | "vertical";

/**
 * Minimum allowed value for `nodeSpacing`. Twice the previous default so
 * even the tightest layout leaves room for status rings and edge labels.
 */
export const MIN_NODE_SPACING = 80;

/**
 * Between-layer spacing is always twice the within-layer node spacing so
 * the layout stays visually consistent across direction toggles.
 */
const BETWEEN_LAYERS_RATIO = 2;

const ELK_DIRECTION: Record<LayoutDirection, "RIGHT" | "DOWN"> = {
  horizontal: "RIGHT",
  vertical: "DOWN",
};

export interface ElkLayoutOptions {
  /**
   * Spacing in pixels between sibling nodes in the same layer. Clamped to
   * {@link MIN_NODE_SPACING}. Between-layer spacing is derived as
   * `nodeSpacing * 2`.
   */
  nodeSpacing?: number;
}

/**
 * Re-runs the layout for the given nodes/edges using ELK (elkjs).
 * Lazy-imports elkjs so consumers that never call this function don't
 * pay the ~400KB bundle cost.
 *
 * Returns a new array of nodes with updated `position` fields; the
 * original node objects are not mutated. Nodes without a corresponding
 * ELK result keep their existing position.
 */
export async function applyElkLayout(
  nodes: FixedLayoutNode[],
  edges: FlowEdge[],
  direction: LayoutDirection = "horizontal",
  options: ElkLayoutOptions = {},
): Promise<FixedLayoutNode[]> {
  const { default: ELK } = await import("elkjs/lib/elk.bundled.js");
  const elk = new ELK();

  const nodeSpacing = Math.max(MIN_NODE_SPACING, options.nodeSpacing ?? MIN_NODE_SPACING);
  const betweenLayers = nodeSpacing * BETWEEN_LAYERS_RATIO;

  const graph = {
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": ELK_DIRECTION[direction],
      "elk.layered.spacing.nodeNodeBetweenLayers": String(betweenLayers),
      "elk.spacing.nodeNode": String(nodeSpacing),
    },
    children: nodes.map((n) => ({
      id: n.id,
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      sources: [e.source],
      targets: [e.target],
    })),
  };

  const laidOut = await elk.layout(graph);
  const positions = new Map<string, { x: number; y: number }>(
    (laidOut.children ?? []).map((c) => [c.id, { x: c.x ?? 0, y: c.y ?? 0 }]),
  );

  return nodes.map((n) => {
    const p = positions.get(n.id);
    return p ? { ...n, position: p } : n;
  });
}
