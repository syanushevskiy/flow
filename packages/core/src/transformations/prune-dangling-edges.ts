import type { FlowEdge } from "com.db.tws.xsight.flow.api";

/** Which endpoint(s) of an edge reference a node that does not exist. */
export type DanglingEndpoint = "source" | "target";

/** An edge dropped by {@link pruneDanglingEdges}, with the offending endpoint(s). */
export interface DroppedEdge {
  edge: FlowEdge;
  missing: DanglingEndpoint[];
}

export interface PrunedEdges {
  /** Edges whose `source` AND `target` both resolve to a node in the graph. */
  valid: FlowEdge[];
  /** Edges removed because an endpoint references a missing node. */
  dropped: DroppedEdge[];
}

/**
 * Partitions `edges` into those whose endpoints both exist among `nodes` and
 * those that reference a node id the graph never declares.
 *
 * A dangling edge is always a data error in the incoming `FlowData`: ELK
 * throws (or mislays the whole graph) when an edge names a port for a node it
 * never received, so a single bad edge can take down the layout for the
 * *valid* nodes too. Callers keep {@link PrunedEdges.valid} and surface
 * {@link PrunedEdges.dropped} (e.g. a console warning) so the offending data
 * is visible without breaking the render.
 */
export function pruneDanglingEdges(
  nodes: readonly { id: string }[],
  edges: readonly FlowEdge[],
): PrunedEdges {
  const ids = new Set(nodes.map((n) => n.id));
  const valid: FlowEdge[] = [];
  const dropped: DroppedEdge[] = [];
  for (const edge of edges) {
    const missing: DanglingEndpoint[] = [];
    if (!ids.has(edge.source)) missing.push("source");
    if (!ids.has(edge.target)) missing.push("target");
    if (missing.length === 0) valid.push(edge);
    else dropped.push({ edge, missing });
  }
  return { valid, dropped };
}
