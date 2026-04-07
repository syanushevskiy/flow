import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";

const runningEdgeKeyframes = `
@keyframes flowRunningDash {
  to {
    stroke-dashoffset: -24;
  }
}`;

let keyframesInjected = false;

function injectKeyframes() {
  if (keyframesInjected) return;
  if (typeof document === "undefined") return;

  const style = document.createElement("style");
  style.textContent = runningEdgeKeyframes;
  document.head.appendChild(style);
  keyframesInjected = true;
}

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
  injectKeyframes();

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
