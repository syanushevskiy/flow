import { getBezierPath, type EdgeProps } from "@xyflow/react";

const EDGE_COLOR = "var(--color-edge-success)";

export function SuccessEdge({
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
    <g>
      <path
        id={id}
        d={edgePath}
        fill="none"
        stroke={EDGE_COLOR}
        strokeWidth={2}
        markerEnd={markerEnd}
        style={style}
      />
      {/* Glowing dot traveling along the path */}
      <circle r="4" fill={EDGE_COLOR}>
        <animateMotion dur="2s" repeatCount="indefinite" path={edgePath} />
      </circle>
      <circle r="6" fill={EDGE_COLOR} opacity="0.3">
        <animateMotion dur="2s" repeatCount="indefinite" path={edgePath} />
      </circle>
    </g>
  );
}
