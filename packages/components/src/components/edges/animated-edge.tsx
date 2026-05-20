import { BaseEdge, type EdgeProps } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useElkRoutedPath } from "./hooks/use-elk-routed-path";

const animatedEdgeStyle: React.CSSProperties = {
  strokeDasharray: "5 5",
  animation: "flowEdgeDash 0.5s linear infinite",
};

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
      style={{ ...style, ...animatedEdgeStyle }}
    />
  );
}
