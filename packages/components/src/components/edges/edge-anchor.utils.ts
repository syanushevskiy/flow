import type { Edge, InternalNode } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { routedMidpoint } from "./routed-path.utils";

/** A point in flow (canvas) coordinates. */
export interface FlowPoint {
  x: number;
  y: number;
}

type HandleKind = "source" | "target";

/**
 * Flow-space centre of the handle an edge attaches to: the handle with the
 * edge's `sourceHandle`/`targetHandle` id, else the node's first handle of
 * that kind, else (not yet measured) the node's own centre.
 */
function handleCentre(
  node: InternalNode,
  kind: HandleKind,
  handleId: string | null | undefined,
): FlowPoint {
  const origin = node.internals.positionAbsolute;
  const handles = node.internals.handleBounds?.[kind] ?? [];
  const handle = (handleId ? handles.find((h) => h.id === handleId) : undefined) ?? handles[0];
  if (handle) {
    return {
      x: origin.x + handle.x + handle.width / 2,
      y: origin.y + handle.y + handle.height / 2,
    };
  }
  return {
    x: origin.x + (node.measured.width ?? 0) / 2,
    y: origin.y + (node.measured.height ?? 0) / 2,
  };
}

/**
 * Where an edge's label sits, in flow coordinates — the point things
 * attached to the edge (its label pill, an edge toolbar) anchor at.
 *
 * Mirrors the edge components' own label maths (`useElkRoutedPath`): the
 * arc-length midpoint of the ELK route when the edge carries `routing`,
 * else the midpoint between its two handles (which is exactly where React
 * Flow's `getBezierPath` puts the label of an unrouted bezier).
 *
 * `null` when the edge or one of its endpoint nodes is unknown.
 */
export function edgeAnchorPoint(
  edge: Edge | undefined,
  source: InternalNode | undefined,
  target: InternalNode | undefined,
): FlowPoint | null {
  if (!edge) return null;
  const routing = (edge.data as { routing?: EdgeRoutingData } | undefined)?.routing;
  if (routing && routing.sections.length > 0) return routedMidpoint(routing.sections);
  if (!source || !target) return null;
  const a = handleCentre(source, "source", edge.sourceHandle);
  const b = handleCentre(target, "target", edge.targetHandle);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}
