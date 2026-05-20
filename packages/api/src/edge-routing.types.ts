/**
 * Edge-routing strategies and the shape ELK emits per edge after layout.
 *
 * Lives in `api` (types-only) so renderers in `components` can consume
 * routing data attached to {@link FlowEdge} without taking a dependency
 * on `core` (which is where ELK is actually invoked).
 */

/**
 * ELK edge-routing strategies surfaced to the UI.
 * - `ORTHOGONAL` — 90° corners; bend points are path corners.
 * - `POLYLINE` — diagonal straight segments; bend points are path corners.
 * - `SPLINES` — smooth cubic Béziers; bend points are control points emitted
 *   in groups of three between start and end.
 */
export type EdgeRouting = "ORTHOGONAL" | "POLYLINE" | "SPLINES";

export interface ElkPoint {
  x: number;
  y: number;
}

export interface ElkEdgeSection {
  startPoint: ElkPoint;
  endPoint: ElkPoint;
  bendPoints?: ElkPoint[];
}

/** Routing data attached to a FlowEdge after layout — mode + ELK sections. */
export interface EdgeRoutingData {
  mode: EdgeRouting;
  sections: ElkEdgeSection[];
}
