import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";

const EDGE_COLOR = "var(--color-edge-running)";

const runningEdgeStyle: React.CSSProperties = {
  stroke: EDGE_COLOR,
  strokeWidth: 2.5,
  strokeDasharray: "8 4",
  animation: "flowRunningDash 0.4s linear infinite",
};

export function RunningEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
}: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <BaseEdge
      id={id}
      path={edgePath}
      markerEnd={markerEnd}
      style={{ ...style, ...runningEdgeStyle }}
    />
  );
}
