import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";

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
      style={{ ...style, ...animatedEdgeStyle }}
    />
  );
}
