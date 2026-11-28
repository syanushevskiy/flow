import { getBezierPath, type GetBezierPathParams } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { routedMidpoint, sectionsToPath } from "../routed-path.utils";

interface UseElkRoutedPathParams extends GetBezierPathParams {
  /** Routing data attached by `setEdgeRoutings` after the last ELK pass. */
  routing?: EdgeRoutingData;
}

/**
 * Builds the SVG `d` attribute for an edge from ELK's per-edge sections
 * (see `sectionsToPath` for the shapes). Falls back to React Flow's
 * straight bezier when `routing` is absent.
 *
 * Uses ELK's section coordinates as-is (no snap to React Flow's handle):
 * with FIXED_POS ELK ports positioned at the visible attachment point,
 * ELK's per-edge endpoints already coincide with where the edge should
 * connect — more accurately than the handle DOM centre.
 */
export function useElkRoutedPath({ routing, ...bezierParams }: UseElkRoutedPathParams) {
  const routedPath =
    routing && routing.sections.length > 0 ? sectionsToPath(routing.mode, routing.sections) : null;
  if (routedPath && routing) {
    // Anchor the label at the routed midpoint (by arc length over the
    // section waypoints), not React Flow's straight-line `labelX/labelY`,
    // which drifts off bent orthogonal/spline routes.
    const mid = routedMidpoint(routing.sections);
    return { edgePath: routedPath, labelX: mid.x, labelY: mid.y };
  }
  const [path, labelX, labelY] = getBezierPath(bezierParams);
  return { edgePath: path, labelX, labelY };
}
