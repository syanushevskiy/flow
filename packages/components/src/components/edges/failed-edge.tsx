import { memo } from "react";
import { BaseEdge, type EdgeProps } from "@xyflow/react";
import type { EdgeRoutingData } from "com.db.tws.xsight.flow.api";
import { useElkRoutedPath } from "./hooks/use-elk-routed-path";
import { EdgeLabel } from "./edge-label";

// Failed-edge styling as Tailwind arbitrary utilities (the `flowFailedDash`
// keyframes live in globals.css). `style` below stays as the React Flow
// passthrough; failed edges carry no `style` of their own, so these stroke
// utilities are authoritative.
const FAILED_EDGE_CLASS =
  "stroke-[var(--color-edge-failed)] [stroke-width:2.5] [stroke-dasharray:8_4] animate-[flowFailedDash_0.4s_linear_infinite]";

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
  const { edgePath, labelX, labelY } = useElkRoutedPath({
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
        className={FAILED_EDGE_CLASS}
        style={style}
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
