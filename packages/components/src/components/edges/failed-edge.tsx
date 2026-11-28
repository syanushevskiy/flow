import { memo } from "react";
import { BaseEdge, type EdgeProps } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useStatusEdge } from "./hooks/use-status-edge";
import { EdgeLabel } from "./edge-label";
import { EdgeWave } from "./edge-wave";

// Failed-edge styling as Tailwind arbitrary utilities (the `flowFailedDash`
// keyframes live in globals.css). `style` below stays as the React Flow
// passthrough; failed edges carry no `style` of their own, so these stroke
// utilities are authoritative.
//
// The `!` on colour and width is load-bearing: React Flow's stylesheet sets
// `stroke` and `stroke-width` on `.react-flow__edge-path` at the same
// specificity and loads after Tailwind, so the unmarked utilities silently
// lose and the edge renders as a thin grey line instead of a red one.
const STATIC_FAILED_EDGE_CLASS =
  "stroke-[var(--color-edge-failed)]! [stroke-width:2.5]! [stroke-dasharray:8_4]";
// The dashes march only while the canvas is animating, never under reduced motion.
const FAILED_EDGE_CLASS = `${STATIC_FAILED_EDGE_CLASS} animate-[flowFailedDash_0.4s_linear_infinite] motion-reduce:animate-none`;
// Mirrors the two stroke utilities above, for the progress wave drawn on this edge.
const FAILED_EDGE_COLOR = "var(--color-edge-failed)";
const FAILED_EDGE_STROKE_WIDTH = 2.5;

export const FailedEdge = memo(function FailedEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  label,
  data,
}: EdgeProps) {
  const { edgePath, labelX, labelY, animated } = useStatusEdge({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    routing: (data as { routing?: EdgeRoutingData } | undefined)?.routing,
  });

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        className={animated ? FAILED_EDGE_CLASS : STATIC_FAILED_EDGE_CLASS}
        style={style}
      />
      <EdgeWave
        edgeId={id}
        sourceX={sourceX}
        sourceY={sourceY}
        targetX={targetX}
        targetY={targetY}
        path={edgePath}
        color={FAILED_EDGE_COLOR}
        baseWidth={FAILED_EDGE_STROKE_WIDTH}
      />
      <EdgeLabel
        id={id}
        label={typeof label === "string" ? label : undefined}
        x={labelX}
        y={labelY}
      />
    </>
  );
});
