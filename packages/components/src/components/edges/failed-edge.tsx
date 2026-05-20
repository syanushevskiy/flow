import { BaseEdge, type EdgeProps } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useElkRoutedPath } from "./hooks/use-elk-routed-path";

const EDGE_COLOR = "var(--color-edge-failed)";

const failedEdgeStyle: React.CSSProperties = {
  stroke: EDGE_COLOR,
  strokeWidth: 2.5,
  strokeDasharray: "8 4",
  animation: "flowFailedDash 0.4s linear infinite",
};

export function FailedEdge({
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
      style={{ ...style, ...failedEdgeStyle }}
    />
  );
}
