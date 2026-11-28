import { type GetBezierPathParams } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useCanvasAnimated } from "../../wave/hooks/use-wave-enabled";
import { useElkRoutedPath } from "./use-elk-routed-path";

interface UseStatusEdgeParams extends GetBezierPathParams {
  routing?: EdgeRoutingData;
}

/**
 * Everything an edge needs to draw itself: its routed path, where its
 * label goes, and whether its dashes may march (`animated` — `false`
 * while the canvas's perpetual animations are switched off or suppressed).
 */
export function useStatusEdge(params: UseStatusEdgeParams) {
  const animated = useCanvasAnimated();
  return { ...useElkRoutedPath(params), animated };
}
