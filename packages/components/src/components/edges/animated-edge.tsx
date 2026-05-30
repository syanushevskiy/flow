import { BaseEdge, type EdgeProps } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useElkRoutedPath } from "./hooks/use-elk-routed-path";

// Dash + marching-ants animation as Tailwind arbitrary utilities (the
// `flowEdgeDash` keyframes live in globals.css). `style` below stays as
// the React Flow passthrough for the computed/selection stroke.
const ANIMATED_EDGE_CLASS = "[stroke-dasharray:5_5] animate-[flowEdgeDash_0.5s_linear_infinite]";

export function AnimatedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  data,
}: EdgeProps) {
  const { edgePath } = useElkRoutedPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    routing: (data as { routing?: EdgeRoutingData } | undefined)?.routing,
  });

  return (
    <BaseEdge
      id={id}
      path={edgePath}
      markerEnd={markerEnd}
      className={ANIMATED_EDGE_CLASS}
      style={style}
    />
  );
}
