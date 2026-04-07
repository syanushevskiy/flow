import { BaseEdge, getBezierPath, type EdgeProps } from "@xyflow/react";

const animatedEdgeStyle: React.CSSProperties = {
  strokeDasharray: "5 5",
  animation: "flowEdgeDash 0.5s linear infinite",
};

const keyframesStyle = `
@keyframes flowEdgeDash {
  to {
    stroke-dashoffset: -10;
  }
}`;

let keyframesInjected = false;

function injectKeyframes() {
  if (keyframesInjected) return;
  if (typeof document === "undefined") return;

  const style = document.createElement("style");
  style.textContent = keyframesStyle;
  document.head.appendChild(style);
  keyframesInjected = true;
}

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
      style={{ ...style, ...animatedEdgeStyle }}
    />
  );
}
